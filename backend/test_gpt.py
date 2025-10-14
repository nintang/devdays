"""
climate_trace_co2_compare.py
------------------------------------------------
Compares company CO2 emissions data against Climate TRACE API.
Supports PDF, DOCX, CSV, and Excel files.
Focuses specifically on CO2 emissions comparison.
Outputs clean JSON comparison results.
"""

import os
import json
import fitz  # PyMuPDF for PDF
import docx
import pandas as pd
import requests
from pydantic import BaseModel, Field
from openai import OpenAI
from dotenv import load_dotenv
from typing import List, Optional
from datetime import datetime

# ---------- CONFIG ----------
load_dotenv()
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

MODEL = "gpt-4o-mini"
CLIMATE_TRACE_API = "https://api.climatetrace.org/v7"
SAVE_STRUCTURED_JSON = True
FOCUS_GAS = "co2"
DEFAULT_YEAR = 2024

# Hardcoded file path - CHANGE THIS TO YOUR FILE
INPUT_FILE = "docu/month_emiss_2024_2025.csv"
# ----------------------------


# ---------- PYDANTIC SCHEMAS ----------
class Location(BaseModel):
    country: Optional[str] = Field(None, description="Country name")
    state: Optional[str] = Field(None, description="State or region")
    name: Optional[str] = Field(None, description="Specific facility or area name")
    owner: Optional[str] = Field(None, description="Company or owner name")
    assetType: Optional[str] = Field(None, description="Type of asset")


class EmissionsSummary(BaseModel):
    gas: str = Field(..., description="Gas type (co2, ch4, n2o, etc.)")
    emissionsQuantity: float = Field(..., description="Emissions in tonnes")
    sector: Optional[str] = Field(None, description="Sector name")
    subsector: Optional[str] = Field(None, description="Subsector name")
    year: Optional[int] = Field(None, description="Year of emissions")
    unit: Optional[str] = Field("tonnes", description="Unit of measurement")


class EmissionsTimePeriod(BaseModel):
    year: Optional[int] = None
    month: Optional[int] = None
    gas: str
    emissionsQuantity: float
    sector: Optional[str] = None
    subsector: Optional[str] = None


class AggregatedEmissions(BaseModel):
    summaries: List[EmissionsSummary] = Field(default_factory=list)
    timeseries: List[EmissionsTimePeriod] = Field(default_factory=list)


class StructuredCompanyData(BaseModel):
    location: Optional[Location] = None
    totals: AggregatedEmissions = Field(default_factory=AggregatedEmissions)
# --------------------------------------


# ---------- FILE EXTRACTION ----------
def extract_text(file_path: str) -> str:
    """Extract text or data from multiple file types."""
    ext = file_path.lower()
    
    print(f"[INFO] Extracting from {os.path.basename(file_path)}...")
    
    if ext.endswith(".pdf"):
        doc = fitz.open(file_path)
        text = "\n".join([page.get_text("text") for page in doc])
        print(f"[INFO] Extracted {len(text)} characters from PDF")
        return text
    
    elif ext.endswith(".docx"):
        d = docx.Document(file_path)
        text = "\n".join([p.text for p in d.paragraphs])
        print(f"[INFO] Extracted {len(text)} characters from DOCX")
        return text
    
    elif ext.endswith(".csv"):
        df = pd.read_csv(file_path)
        print(f"[INFO] Loaded CSV with {len(df)} rows, {len(df.columns)} columns")
        return df.to_csv(index=False)
    
    elif ext.endswith((".xlsx", ".xls")):
        df = pd.read_excel(file_path)
        print(f"[INFO] Loaded Excel with {len(df)} rows, {len(df.columns)} columns")
        return df.to_csv(index=False)
    
    else:
        raise ValueError(f"[ERROR] Unsupported file type: {ext}")
# ------------------------------------


# ---------- SECTOR MAPPING ----------
def map_sector_to_climate_trace(sector: str, subsector: str = None) -> tuple:
    """
    Map company sector/subsector names to Climate TRACE taxonomy.
    """
    
    sector_mapping = {
        "electricity generation": "power",
        "electricity": "power",
        "power generation": "power",
        "power plants": "power",
        "energy": "power",
        "transportation": "transportation",
        "transport": "transportation",
        "manufacturing": "manufacturing",
        "industrial": "manufacturing",
        "agriculture": "agriculture",
        "forestry": "forestry-and-land-use",
        "waste": "waste",
        "buildings": "buildings",
        "oil and gas": "oil-and-gas",
        "petroleum": "oil-and-gas",
        "coal": "coal-mining"
    }
    
    # Map sector
    mapped_sector = None
    if sector:
        sector_lower = sector.lower().strip()
        mapped_sector = sector_mapping.get(sector_lower, sector_lower)
    
    # Map subsector
    mapped_subsector = None
    if subsector:
        subsector_lower = subsector.lower().strip()
        
        if "fossil" in subsector_lower or "power plant" in subsector_lower:
            mapped_subsector = "fossil-fuel-operations"
        elif "coal" in subsector_lower:
            mapped_subsector = "coal"
        elif "gas" in subsector_lower and "natural" in subsector_lower:
            mapped_subsector = "gas"
        elif "oil" in subsector_lower:
            mapped_subsector = "oil"
    
    return mapped_sector, mapped_subsector
# ------------------------------------


# ---------- CLIMATE TRACE API HELPERS ----------
def search_california_gadm_id():
    """Search for California's GADM ID."""
    url = f"{CLIMATE_TRACE_API}/admins"
    params = {"name": "California", "level": 1}
    
    try:
        r = requests.get(url, params=params, timeout=10)
        r.raise_for_status()
        results = r.json()
        
        if results and len(results) > 0:
            gadm_id = results[0].get("id")
            full_name = results[0].get("full_name")
            print(f"[INFO] Found: {full_name} (ID: {gadm_id})")
            return gadm_id
        else:
            print("[WARNING] California not found in GADM database")
            return None
    except Exception as e:
        print(f"[WARNING] Error searching for California: {e}")
        return None


def get_climate_trace_subsectors(sector: str):
    """Get available subsectors for a sector."""
    url = f"{CLIMATE_TRACE_API}/definitions/sectors/{sector}"
    try:
        r = requests.get(url, timeout=10)
        r.raise_for_status()
        data = r.json()
        subsectors = data.get("subSectors", [])
        print(f"[INFO] Available subsectors for '{sector}':")
        for sub in subsectors[:10]:
            print(f"       - {sub}")
        if len(subsectors) > 10:
            print(f"       ... and {len(subsectors) - 10} more")
        return subsectors
    except Exception as e:
        print(f"[WARNING] Error fetching subsectors: {e}")
        return []


def get_climate_trace_emissions(
    year: int = DEFAULT_YEAR,
    gas: str = FOCUS_GAS,
    gadm_id: Optional[str] = None,
    sector: Optional[str] = None,
    subsector: Optional[str] = None
) -> Optional[dict]:
    """
    Fetch aggregated emissions data from Climate TRACE API.
    """
    url = f"{CLIMATE_TRACE_API}/sources/emissions"
    
    params = {
        "year": year,
        "gas": gas
    }
    
    if gadm_id:
        params["gadmId"] = gadm_id
    
    if sector:
        params["sectors"] = sector
    
    if subsector:
        params["subsectors"] = subsector
    
    try:
        print(f"[INFO] Calling Climate TRACE API: {url}")
        print(f"[INFO] Parameters:")
        for key, val in params.items():
            print(f"       {key}: {val}")
        
        r = requests.get(url, params=params, timeout=20)
        r.raise_for_status()
        data = r.json()
        
        print(f"[INFO] API Response received")
        
        # Show location info
        location_info = data.get("location", {})
        if location_info:
            print(f"[INFO] Location: {location_info.get('name', 'N/A')}")
        
        # Show what data we got
        if "totals" in data:
            totals = data["totals"]
            if "summaries" in totals and totals["summaries"]:
                print(f"[INFO] Found {len(totals['summaries'])} emission summaries")
                for summary in totals["summaries"]:
                    gas_type = summary.get("gas", "unknown")
                    quantity = summary.get("emissionsQuantity", 0)
                    print(f"       - {gas_type}: {quantity:,.2f} tonnes")
            
            if "timeseries" in totals and totals["timeseries"]:
                print(f"[INFO] Found {len(totals['timeseries'])} time periods")
        
        return data
    
    except requests.exceptions.HTTPError as e:
        print(f"[ERROR] HTTP Error {e.response.status_code}")
        try:
            error_detail = e.response.json()
            print(f"[ERROR] Details: {json.dumps(error_detail, indent=6)}")
        except:
            print(f"[ERROR] Response: {e.response.text[:500]}")
        return None
    except Exception as e:
        print(f"[ERROR] {e}")
        return None
# ----------------------------------------------


# ---------- GPT STRUCTURING ----------
def convert_to_climate_trace_schema(text: str) -> Optional[StructuredCompanyData]:
    """
    Use GPT to convert arbitrary emission data into Climate TRACE schema.
    Focuses on CO2 emissions.
    """
    system_prompt = """You are a data structuring expert for environmental emissions data.

Convert the provided emissions data into a structured JSON format matching this schema:

{
  "location": {
    "country": "USA",
    "state": "California",
    "name": "Facility or region name",
    "owner": "Company name",
    "assetType": "Type of facility"
  },
  "totals": {
    "summaries": [
      {
        "gas": "co2",
        "emissionsQuantity": 123456.78,
        "sector": "Electricity Generation",
        "subsector": "Power Plants",
        "year": 2024,
        "unit": "tonnes"
      }
    ],
    "timeseries": [
      {
        "year": 2024,
        "month": 1,
        "gas": "co2",
        "emissionsQuantity": 10000.0,
        "sector": "Electricity Generation",
        "subsector": "Power Plants"
      }
    ]
  }
}

CRITICAL RULES:
1. Convert ALL gas names to LOWERCASE: CO2 → co2, SO2 → so2, NOx → nox
2. Keep emissions quantities in tonnes (do not convert units)
3. Extract month and year from timeseries if available
4. Preserve sector and subsector names as written in the source
5. For location.country, use ISO3 codes (USA not United States)
6. If state/region is California, set location.state = "California"
7. Only include data clearly stated in the source - no assumptions

Return ONLY valid JSON, no explanations."""

    try:
        print("[INFO] Structuring data with GPT...")
        
        completion = client.beta.chat.completions.parse(
            model=MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": text[:12000]}
            ],
            response_format=StructuredCompanyData,
            temperature=0
        )
        
        structured = completion.choices[0].message.parsed
        
        if structured:
            print(f"[INFO] Successfully structured data")
            
            # Normalize gas names to lowercase
            for summary in structured.totals.summaries:
                summary.gas = summary.gas.lower()
            
            for ts in structured.totals.timeseries:
                ts.gas = ts.gas.lower()
            
            if structured.location:
                print(f"[INFO] Location: {structured.location.name or structured.location.country}")
            if structured.totals.summaries:
                co2_summaries = [s for s in structured.totals.summaries if s.gas == "co2"]
                print(f"[INFO] Found {len(structured.totals.summaries)} emission summaries ({len(co2_summaries)} CO2)")
        
        return structured
    
    except Exception as e:
        print(f"[ERROR] GPT structuring error: {e}")
        return None
# ------------------------------------


# ---------- COMPARISON LOGIC ----------
def compare_co2_emissions(
    company_data: StructuredCompanyData,
    trace_data: dict
) -> dict:
    """
    Compare company CO2 emissions against Climate TRACE data.
    """
    result = {
        "status": "unknown",
        "company_co2_tonnes": None,
        "climate_trace_co2_tonnes": None,
        "difference_tonnes": None,
        "difference_percentage": None,
        "assessment": "",
        "notes": [],
        "company_sector": None,
        "company_subsector": None,
        "climate_trace_sector": None,
        "climate_trace_subsector": None,
        "climate_trace_gas": None,
        "other_gases": []
    }
    
    if not company_data or not company_data.totals.summaries:
        result["status"] = "error"
        result["assessment"] = "No company emissions data found"
        return result
    
    if not trace_data:
        result["status"] = "error"
        result["assessment"] = "No Climate TRACE data received"
        return result
    
    # Extract company CO2 emissions
    company_co2 = None
    for summary in company_data.totals.summaries:
        if summary.gas.lower() == "co2":
            company_co2 = summary.emissionsQuantity
            result["company_sector"] = summary.sector
            result["company_subsector"] = summary.subsector
            result["company_year"] = summary.year or DEFAULT_YEAR
        else:
            # Track other gases
            result["other_gases"].append({
                "gas": summary.gas.upper(),
                "emissions_tonnes": summary.emissionsQuantity
            })
    
    if company_co2 is None:
        result["status"] = "error"
        result["assessment"] = "No CO2 emissions found in company data"
        return result
    
    result["company_co2_tonnes"] = company_co2
    
    # Extract Climate TRACE CO2 emissions
    trace_totals = trace_data.get("totals", {})
    trace_summaries = trace_totals.get("summaries", [])
    
    print(f"[INFO] Searching for CO2 in {len(trace_summaries)} Climate TRACE summaries...")
    
    trace_co2 = None
    for summary in trace_summaries:
        gas = summary.get("gas", "").lower()
        print(f"[INFO] Checking: {gas}")
        
        if gas in ["co2", "co2e_100yr", "co2e"]:
            trace_co2 = summary.get("emissionsQuantity")
            result["climate_trace_sector"] = summary.get("sector")
            result["climate_trace_subsector"] = summary.get("subsector")
            result["climate_trace_gas"] = gas
            print(f"[INFO] Found match: {gas} = {trace_co2:,.2f} tonnes")
            break
    
    if trace_co2 is None:
        result["status"] = "no_match"
        result["assessment"] = "No matching CO2 data found in Climate TRACE response"
        result["notes"].append("Climate TRACE may not have data for this specific sector/location combination")
        return result
    
    result["climate_trace_co2_tonnes"] = trace_co2
    
    # Calculate difference
    difference = company_co2 - trace_co2
    difference_pct = (difference / trace_co2 * 100) if trace_co2 != 0 else 0
    
    result["difference_tonnes"] = difference
    result["difference_percentage"] = difference_pct
    
    # Determine status
    if abs(difference_pct) < 5:
        result["status"] = "excellent"
        result["assessment"] = "Excellent match - within 5% tolerance"
    elif abs(difference_pct) < 15:
        result["status"] = "good"
        if difference > 0:
            result["assessment"] = f"Good - slight variance of {difference_pct:.2f}% higher than Climate TRACE"
        else:
            result["assessment"] = f"Good - slight variance of {abs(difference_pct):.2f}% lower than Climate TRACE"
    elif abs(difference_pct) < 30:
        result["status"] = "acceptable"
        if difference > 0:
            result["assessment"] = f"Acceptable - company reports {difference_pct:.2f}% more"
        else:
            result["assessment"] = f"Acceptable - company reports {abs(difference_pct):.2f}% less"
    else:
        result["status"] = "significant_difference"
        if difference > 0:
            result["assessment"] = f"Large difference - company reports {difference_pct:.2f}% more"
        else:
            result["assessment"] = f"Large difference - company reports {abs(difference_pct):.2f}% less"
        result["notes"].append("This may indicate different scopes, boundaries, or time periods")
    
    return result
# --------------------------------------


# ---------- JSON REPORT GENERATION ----------
def generate_json_report(
    comparison: dict,
    company_data: StructuredCompanyData,
    trace_data: dict,
    file_path: str,
    params: dict
) -> dict:
    """Generate comprehensive JSON report."""
    
    report = {
        "metadata": {
            "analysis_date": datetime.now().isoformat(),
            "input_file": file_path,
            "focus_gas": FOCUS_GAS,
            "analysis_year": DEFAULT_YEAR
        },
        "location": None,
        "company_data": {
            "co2_emissions_tonnes": comparison["company_co2_tonnes"],
            "sector": comparison["company_sector"],
            "subsector": comparison["company_subsector"],
            "other_gases": comparison["other_gases"]
        },
        "climate_trace_data": {
            "co2_emissions_tonnes": comparison["climate_trace_co2_tonnes"],
            "gas_type": comparison["climate_trace_gas"],
            "sector": comparison["climate_trace_sector"],
            "subsector": comparison["climate_trace_subsector"],
            "location_name": trace_data.get("location", {}).get("name")
        },
        "comparison": {
            "status": comparison["status"],
            "assessment": comparison["assessment"],
            "difference_tonnes": comparison["difference_tonnes"],
            "difference_percentage": comparison["difference_percentage"],
            "notes": comparison["notes"]
        },
        "api_parameters": params
    }
    
    # Add location data
    if company_data.location:
        report["location"] = {
            "country": company_data.location.country,
            "state": company_data.location.state,
            "name": company_data.location.name,
            "owner": company_data.location.owner,
            "asset_type": company_data.location.assetType
        }
    
    return report
# -------------------------------------------


# ---------- CONSOLE OUTPUT ----------
def print_json_comparison(comparison_report: dict):
    """Print comparison report as formatted JSON."""
    
    print("\n" + "="*80)
    print("CO2 EMISSIONS COMPARISON REPORT")
    print("="*80 + "\n")
    
    print(json.dumps(comparison_report, indent=2))
    
    print("\n" + "="*80 + "\n")
# ------------------------------------


# ---------- MAIN PIPELINE ----------
def analyze_file(file_path: str):
    """
    Main analysis pipeline.
    """
    
    print(f"\n{'='*80}")
    print(f"CLIMATE TRACE CO2 EMISSIONS ANALYSIS")
    print(f"{'='*80}")
    print(f"[INFO] Input File: {file_path}")
    print(f"[INFO] Focus Gas:  CO2")
    print(f"[INFO] Year:       {DEFAULT_YEAR}\n")
    
    # Check if file exists
    if not os.path.exists(file_path):
        print(f"[ERROR] File not found: {file_path}")
        print(f"[ERROR] Please update INPUT_FILE variable at the top of the script")
        return
    
    # Step 1: Extract
    try:
        text = extract_text(file_path)
    except Exception as e:
        print(f"[ERROR] Failed to extract file: {e}")
        return
    
    # Step 2: Structure with GPT
    structured = convert_to_climate_trace_schema(text)
    if not structured:
        print("[ERROR] Could not structure the data")
        return
    
    # Save structured data
    if SAVE_STRUCTURED_JSON:
        base_name = os.path.splitext(os.path.basename(file_path))[0]
        json_path = f"{base_name}_structured.json"
        with open(json_path, "w") as f:
            json.dump(structured.model_dump(exclude_none=True), f, indent=2)
        print(f"[INFO] Structured data saved: {json_path}\n")
    
    # Step 3: Determine location and get GADM ID
    gadm_id = None
    if structured.location:
        location_name = (structured.location.state or structured.location.name or "").lower()
        
        if "california" in location_name or location_name == "ca":
            print(f"[INFO] Searching for California GADM ID...")
            gadm_id = search_california_gadm_id()
    
    # Step 4: Map sector/subsector to Climate TRACE taxonomy
    company_sector = None
    company_subsector = None
    
    for summary in structured.totals.summaries:
        if summary.gas == "co2":
            company_sector = summary.sector
            company_subsector = summary.subsector
            break
    
    mapped_sector, mapped_subsector = map_sector_to_climate_trace(company_sector, company_subsector)
    
    print(f"\n[INFO] Sector Mapping:")
    print(f"       Company Sector:    {company_sector}")
    print(f"       Mapped to:         {mapped_sector}")
    print(f"       Company Subsector: {company_subsector}")
    print(f"       Mapped to:         {mapped_subsector or 'Will search all subsectors'}")
    
    # Optional: Show available subsectors
    if mapped_sector and not mapped_subsector:
        get_climate_trace_subsectors(mapped_sector)
    
    # Step 5: Fetch Climate TRACE data
    print(f"\n{'-'*80}")
    print("[INFO] Fetching Climate TRACE Reference Data...")
    print(f"{'-'*80}\n")
    
    trace_data = get_climate_trace_emissions(
        year=DEFAULT_YEAR,
        gas=FOCUS_GAS,
        gadm_id=gadm_id,
        sector=mapped_sector,
        subsector=mapped_subsector
    )
    
    # If no data with subsector, try without it
    if not trace_data or not trace_data.get("totals", {}).get("summaries"):
        print(f"\n[WARNING] No data found with subsector filter")
        print(f"[INFO] Retrying without subsector filter...")
        
        trace_data = get_climate_trace_emissions(
            year=DEFAULT_YEAR,
            gas=FOCUS_GAS,
            gadm_id=gadm_id,
            sector=mapped_sector,
            subsector=None
        )
    
    # If still no data, try without location
    if not trace_data or not trace_data.get("totals", {}).get("summaries"):
        print(f"\n[WARNING] No data found with location filter")
        print(f"[INFO] Retrying with sector only (global data)...")
        
        trace_data = get_climate_trace_emissions(
            year=DEFAULT_YEAR,
            gas=FOCUS_GAS,
            gadm_id=None,
            sector=mapped_sector,
            subsector=None
        )
    
    if not trace_data:
        print("\n[ERROR] Failed to fetch any Climate TRACE data")
        return
    
    # Step 6: Compare
    print(f"\n{'-'*80}")
    print(f"[INFO] Comparing Company vs Climate TRACE CO2 Emissions...")
    print(f"{'-'*80}\n")
    
    comparison = compare_co2_emissions(structured, trace_data)
    
    # Step 7: Generate JSON Report
    api_params = {
        "year": DEFAULT_YEAR,
        "gas": FOCUS_GAS,
        "gadm_id": gadm_id,
        "sector": mapped_sector,
        "subsector": mapped_subsector
    }
    
    comparison_report = generate_json_report(
        comparison,
        structured,
        trace_data,
        file_path,
        api_params
    )
    
    # Step 8: Output JSON to console
    print_json_comparison(comparison_report)
    
    # Step 9: Save JSON report to file
    report_filename = f"{os.path.splitext(os.path.basename(file_path))[0]}_comparison_report.json"
    with open(report_filename, "w") as f:
        json.dump(comparison_report, f, indent=2)
    
    print(f"[INFO] Comparison report saved: {report_filename}")
    
    # Step 10: Save full detailed report
    detailed_report = {
        "comparison_summary": comparison_report,
        "structured_company_data": structured.model_dump(exclude_none=True),
        "climate_trace_full_response": trace_data
    }
    
    detailed_filename = f"{os.path.splitext(os.path.basename(file_path))[0]}_detailed_report.json"
    with open(detailed_filename, "w") as f:
        json.dump(detailed_report, f, indent=2)
    
    print(f"[INFO] Detailed report saved: {detailed_filename}")
    print(f"\n[SUCCESS] Analysis complete!\n")


# ---------- ENTRY POINT ----------
if __name__ == "__main__":
    analyze_file(INPUT_FILE)