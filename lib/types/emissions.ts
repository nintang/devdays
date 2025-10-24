import { z } from 'zod';

// Base emission entry schema
export const emissionEntrySchema = z.object({
  source_id: z.string(),
  source_name: z.string(),
  source_type: z.string(),
  iso3_country: z.string(),
  original_inventory_sector: z.string(),
  start_time: z.string(),
  end_time: z.string(),
  temporal_granularity: z.string(),
  gas: z.string(),
  emissions_quantity: z.number(),
  emissions_factor: z.number(),
  emissions_factor_units: z.string(),
  capacity: z.number(),
  capacity_units: z.string(),
  capacity_factor: z.number(),
  activity: z.number(),
  activity_units: z.string(),
  lat: z.number(),
  lon: z.number(),
  climate_trace_asset_id: z.string().optional()
});

export type EmissionEntry = z.infer<typeof emissionEntrySchema>;

// Aggregated facility emissions
export interface FacilityEmissions {
  facility_id: string;
  facility_name: string;
  sector: string;
  location: {
    lat: number;
    lon: number;
    country: string;
  };
  emissions: {
    co2: number;
    ch4: number;
    n2o: number;
    co2e: number;
  };
  period: {
    start: string;
    end: string;
  };
  metadata: {
    capacity: number;
    capacity_units: string;
    capacity_factor: number;
  };
  climate_trace_asset_id?: string;
}

// Climate TRACE comparison result
export interface EmissionsComparisonResult {
  facility_id: string;
  facility_name: string;
  reported_emissions: {
    co2e: number;
    breakdown: {
      co2: number;
      ch4: number;
      n2o: number;
    };
  };
  climate_trace_emissions: {
    co2e: number;
    uncertainty_range?: {
      min: number;
      max: number;
    };
  };
  discrepancy: {
    absolute: number;
    percentage: number;
    status: 'verified' | 'minor_discrepancy' | 'major_discrepancy' | 'not_found';
  };
  sector: string;
  period: {
    start: string;
    end: string;
  };
}

// Conversion factors for GWP (Global Warming Potential)
export const GWP_FACTORS = {
  co2: 1,
  ch4: 28,    // 100-year GWP
  n2o: 265,   // 100-year GWP
} as const;

// Helper function to calculate CO2e
export function calculateCO2e(emissions: { [key: string]: number }): number {
  return Object.entries(emissions).reduce((total, [gas, quantity]) => {
    const gwp = GWP_FACTORS[gas as keyof typeof GWP_FACTORS] || 1;
    return total + quantity * gwp;
  }, 0);
}

// Helper to standardize sector names
export const standardizeSector = (sector: string): string => {
  const sectorMap: { [key: string]: string } = {
    'oil-and-gas-refining': 'oil-and-gas',
    'electricity-generation': 'power',
    'petrochemical-steam-cracking': 'manufacturing',
    'solid-waste-disposal': 'waste',
  };
  return sectorMap[sector.toLowerCase()] || sector.toLowerCase();
};