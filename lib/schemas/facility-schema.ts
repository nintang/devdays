import { z } from 'zod'

export const emissionsReportSchema = z.array(z.object({
  facility_name: z.string(),
  facility_id: z.string().optional(),
  sector: z.string(),
  location: z.string(),
  reported_emissions: z.number(),
  reporting_period: z.string(),
  latitude: z.union([z.string(), z.number()]).transform(val => Number(val)),
  longitude: z.union([z.string(), z.number()]).transform(val => Number(val))
}))

export type EmissionsReportData = z.infer<typeof emissionsReportSchema>

export const facilityComparisonSchema = z.array(z.object({
  facility_name: z.string(),
  facility_id: z.string().optional(),
  sector: z.string(),
  emissions_2019: z.number().optional(),
  emissions_2020: z.number().optional(),
  emissions_2021: z.number().optional(),
  emissions_2022: z.number().optional(),
  location: z.string().optional(),
  permit_number: z.string().optional()
}))

export type FacilityComparisonData = z.infer<typeof facilityComparisonSchema>