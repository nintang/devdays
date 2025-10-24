# Emissions Reports Feature

## Overview

The Reports page provides a comprehensive platform for uploading, analyzing, and comparing facility emissions data with independent Climate TRACE satellite data. This feature promotes **transparency** in emissions reporting by allowing verification against third-party data sources.

## Access

Navigate to **Reports** in the sidebar under the Documents section, or go directly to `/reports`.

## Use Cases

### 1. Company Employee - Transparency Verification

**Purpose**: Companies can upload their self-reported emissions data to verify accuracy and demonstrate transparency.

**Workflow**:
1. Click "Upload Report (CSV or JSON)"
2. Select your emissions report file
3. Review uploaded facilities
4. Click "Compare with Climate TRACE" 
5. View verification results with status badges:
   - ✅ **Verified**: Reports match Climate TRACE data (within 5%)
   - ⚠️ **Minor Discrepancy**: 5-20% difference
   - 🚨 **Major Discrepancy**: >20% difference
   - ❓ **Not Found**: No matching Climate TRACE facility

### 2. Researcher - Multi-Facility Analysis

**Purpose**: Researchers can upload datasets to compare emissions across multiple facilities, locations, or companies.

**Workflow**:
1. Upload CSV/JSON with multiple facility records
2. Compare all facilities simultaneously
3. Analyze patterns in discrepancies
4. Export results for further analysis

## File Formats

### CSV Format

```csv
facilityName,facilityId,location,sector,reportedEmissions,reportingPeriod,latitude,longitude
Acme Power Plant,ACME-001,Louisiana,power,1250000,2024,30.5,-91.5
Bayou Manufacturing,BAYOU-002,Louisiana,manufacturing,850000,2024,30.2,-92.1
```

**Required Fields**:
- `facilityName`: Name of the facility
- `reportedEmissions`: Total emissions in tons CO2e
- `reportingPeriod`: Year (e.g., "2024")

**Optional Fields**:
- `facilityId`: Unique identifier
- `location`: State/region name
- `sector`: Industry sector (power, manufacturing, mineral-extraction, etc.)
- `latitude`, `longitude`: Geographic coordinates

### JSON Format

```json
{
  "reportMetadata": {
    "companyName": "Example Corp",
    "reportingYear": 2024,
    "submittedBy": "Environmental Manager",
    "submissionDate": "2024-12-31"
  },
  "facilities": [
    {
      "facilityName": "Acme Power Plant",
      "facilityId": "ACME-001",
      "location": "Louisiana",
      "sector": "power",
      "reportedEmissions": 1250000,
      "reportingPeriod": "2024",
      "coordinates": {
        "latitude": 30.5,
        "longitude": -91.5
      }
    }
  ]
}
```

## Features

### 1. File Upload
- Drag-and-drop or browse to upload
- Supports CSV and JSON formats
- Real-time validation and parsing
- Preview uploaded data before comparison

### 2. Sample Data Generation
- Generate dummy data for testing
- Includes 4 sample facilities in Louisiana
- Useful for understanding the feature before uploading real data

### 3. Climate TRACE Comparison
- Automatically matches facilities by name and location
- Uses fuzzy matching algorithm for flexible name matching
- Fetches real-time data from Climate TRACE API v7
- Calculates percentage differences

### 4. Visualizations

#### Comparison Results Table
- Lists all facilities with status badges
- Shows reported vs Climate TRACE emissions
- Displays absolute and percentage differences
- Color-coded by discrepancy level

#### Bar Chart
- Side-by-side comparison of reported vs Climate TRACE data
- Easy visual identification of discrepancies
- Interactive tooltips with exact values

#### Transparency Scatter Plot
- X-axis: Climate TRACE emissions
- Y-axis: Reported emissions
- Points near diagonal line = good agreement
- Color-coded by verification status:
  - 🟢 Green: Verified
  - 🟡 Yellow: Minor discrepancy
  - 🔴 Red: Major discrepancy

### 5. Summary Statistics
- Total facilities analyzed
- Count of verified facilities
- Count of minor discrepancies
- Count of major discrepancies

### 6. Download Templates
- Pre-formatted CSV template
- Pre-formatted JSON template
- Field descriptions and guidance

## How Matching Works

The system uses a multi-factor matching algorithm:

1. **Name Similarity**: Compares facility names using word matching
2. **Location**: Filters by geographic region/state
3. **Coordinates**: Uses lat/lon if provided for precise matching
4. **Sector**: Considers industry sector for disambiguation

Match threshold: 30% name similarity required for a match.

## Comparison Logic

### Status Determination

```
|Difference| ≤ 5%        → Verified ✅
5% < |Difference| ≤ 20%  → Minor Discrepancy ⚠️
|Difference| > 20%       → Major Discrepancy 🚨
No Climate TRACE match   → Not Found ❓
```

### Percentage Calculation

```
Percentage Difference = ((Reported - ClimateTRACE) / ClimateTRACE) × 100%
```

- **Positive**: Reported emissions higher than Climate TRACE
- **Negative**: Reported emissions lower than Climate TRACE

## Example Scenarios

### Scenario 1: Perfect Transparency
**Company**: Green Energy Corp  
**Result**: All 5 facilities verified with <3% difference  
**Outcome**: Strong evidence of accurate self-reporting

### Scenario 2: Under-Reporting
**Company**: Industrial Manufacturing Inc  
**Result**: 3/4 facilities show 15-25% lower reported emissions  
**Outcome**: Potential under-reporting identified, investigation recommended

### Scenario 3: Data Quality Issues
**Company**: Regional Power Co  
**Result**: 2/3 facilities "Not Found" in Climate TRACE  
**Outcome**: Need to verify facility names or check if facilities are in Climate TRACE database

## Technical Details

### API Integration
- Uses Climate TRACE API v7 `/sources/ranked` endpoint
- Fetches up to 500 sources per request
- Filters by country (USA) and optional sector

### Data Processing
- Client-side CSV/JSON parsing
- Async/await pattern for API calls
- Error handling with user-friendly messages
- Toast notifications for user feedback

### Performance
- Efficient batch comparison using `Promise.all`
- Limits to reasonable dataset sizes
- Responsive UI with loading states

## Future Enhancements

1. **Export Results**: Download comparison results as PDF/CSV
2. **Historical Tracking**: Compare reports across multiple years
3. **Advanced Matching**: Machine learning for better facility matching
4. **Bulk Upload**: Process multiple report files at once
5. **API Integration**: Allow direct API uploads from company systems
6. **Certifications**: Generate transparency certificates for verified reports
7. **Anomaly Detection**: Flag unusual patterns in emissions data
8. **Geographic Clustering**: Analyze emissions by region/county
9. **Sector Benchmarking**: Compare against industry averages
10. **Real-time Monitoring**: Alert companies of discrepancies

## Sample Data for Testing

Click "Generate Sample Data" to create 4 dummy facilities:

1. **Acme Power Plant** - Power sector, 1.25M tons CO2e
2. **Bayou Manufacturing Complex** - Manufacturing, 850K tons CO2e  
3. **Gulf Coast Refinery** - Mineral extraction, 2.1M tons CO2e
4. **Delta Chemical Plant** - Manufacturing, 670K tons CO2e

All facilities are located in Louisiana with realistic coordinates.

## Benefits

### For Companies
- ✅ Demonstrate transparency and accuracy
- ✅ Identify internal data quality issues
- ✅ Build stakeholder trust
- ✅ Meet disclosure requirements

### For Researchers
- 🔬 Compare multiple data sources
- 🔬 Identify systematic biases
- 🔬 Validate self-reported data
- 🔬 Support academic studies

### For Regulators
- 📊 Verify compliance reporting
- 📊 Identify non-compliant facilities
- 📊 Prioritize inspections
- 📊 Track improvement over time

## Support

For questions or issues with the Reports feature, contact the development team or file an issue in the repository.
