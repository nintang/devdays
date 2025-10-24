import { z } from 'zod'

export const emissionsUploadSchema = z.array(z.object({
  source_id: z.union([z.string(), z.number()]).transform(val => String(val)),
  source_name: z.string(),
  source_type: z.string(),
  iso3_country: z.string(),
  climate_trace_sector: z.string(),
  original_inventory_sector: z.string(),
  reporting_period: z.string(),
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
  verification_status: z.string(),
  verification_body: z.string(),
  lat: z.number(),
  lon: z.number(),
  climate_trace_asset_id: z.string()
}))

export type EmissionsUploadData = z.infer<typeof emissionsUploadSchema>