export interface CtProvider {
  provider_id: string;   // e.g., "watttime", "gem", "transitionzero"
  name: string;
  sectors: string[];
  methodology_url?: string;
  update_cadence?: string;
  attribution?: string;  // e.g., "CC BY 4.0 – Climate TRACE coalition"
}

export interface CtObservation {
  asset_id: string;
  asset_name?: string;
  asset_type?: string;
  sector: string;                 // e.g., "power"
  subsector?: string;
  country_iso?: string;
  lat?: number; 
  lon?: number;

  period_type: "annual" | "monthly";
  year: number;
  month?: number;
  gas: "CO2" | "CH4" | "N2O" | "CO2e-100" | "CO2e-20";
  emissions_tons: number;

  activity_value?: number;        // e.g., MWh
  activity_units?: string;        // "MWh"
  capacity?: number;              // MW
  capacity_factor?: number;       // 0..1
  emission_factor?: number;       // tCO2/MWh
  emission_factor_units?: string;

  owner_name?: string;
  owner_parent?: string;
  owner_grouping?: string;
  owner_percent?: number;

  provider_id: string;            // CtProvider link
  inventory_created_at?: string;  // timestamps present in downloads
  inventory_modified_at?: string;
  ct_release?: string;            // e.g., "v4.0" (pin for reproducibility)
  data_quality?: "estimated" | "observed" | "modeled" | "blended";
}

export interface CtQuery {
  sectors?: string[];
  countries?: string[];
  owner_grouping?: string;
  period_type?: "annual" | "monthly";
  year?: number; 
  month?: number;
  gases?: Array<"CO2"|"CH4"|"N2O"|"CO2e-100"|"CO2e-20">;
  provider_id?: string;
  limit?: number;
}

export interface FacilityMatch {
  facility_id: string;
  ct_asset_id: string;
  match_confidence: number;
  match_method: "name_fuzzy" | "geo_proximity" | "owner_grouping" | "combined";
  distance_km?: number;
}
