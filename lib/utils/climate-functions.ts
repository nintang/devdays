import { z } from "zod"

// Function schemas for OpenAI function calling

export const searchTopPollutedPlacesSchema = z.object({
  region: z.string().describe("The region to search (state name, parish, or county)"),
  limit: z.number().default(5).describe("Number of top polluted places to return"),
  sector: z.string().optional().describe("Optional sector filter (e.g., power, transportation, manufacturing)"),
})

export const getEmissionsDataSchema = z.object({
  region: z.string().describe("The region to query (state name, country code, etc.)"),
  year: z.number().optional().describe("Specific year for emissions data"),
  sector: z.string().optional().describe("Specific sector to filter by"),
  gas: z.string().optional().describe("Type of gas (co2, ch4, n2o, co2e)"),
})

export const compareRegionsSchema = z.object({
  regions: z.array(z.string()).describe("Array of region names to compare"),
  metric: z.string().default("total_emissions").describe("Metric to compare"),
  years: z.array(z.number()).optional().describe("Years to include in comparison"),
  sector: z.string().optional().describe("Sector to focus comparison on"),
})

export const searchAssetsByTypeSchema = z.object({
  region: z.string().describe("Region to search within"),
  assetType: z.string().describe("Type of asset (e.g., power plants, factories, refineries)"),
  limit: z.number().default(10).describe("Number of assets to return"),
  sector: z.string().optional().describe("Sector filter"),
})

export const getClimateTimeSeriesSchema = z.object({
  region: z.string().describe("Region to get time series data for"),
  startYear: z.number().describe("Start year for the time series"),
  endYear: z.number().describe("End year for the time series"),
  sector: z.string().optional().describe("Sector to filter by"),
  gas: z.string().optional().describe("Gas type to focus on"),
})

export const answerQuestionSchema = z.object({
  question: z.string().describe("The user's question about climate data"),
  context: z.string().optional().describe("Additional context from previous actions"),
})

// Export all function definitions
export const climateFunctions = {
  searchTopPollutedPlaces: {
    name: "searchTopPollutedPlaces",
    description: "Find the most polluted locations in a region based on emissions data. Returns a list of places with coordinates for map visualization.",
    parameters: searchTopPollutedPlacesSchema,
  },
  getEmissionsData: {
    name: "getEmissionsData",
    description: "Get emissions statistics and metrics for a specific region. Returns key statistics like total emissions, per capita emissions, sector breakdown.",
    parameters: getEmissionsDataSchema,
  },
  compareRegions: {
    name: "compareRegions",
    description: "Compare climate and emissions data between multiple regions. Returns comparison data suitable for charts and visualizations.",
    parameters: compareRegionsSchema,
  },
  searchAssetsByType: {
    name: "searchAssetsByType",
    description: "Search for specific types of emission sources (power plants, factories, etc.) in a region. Returns locations with details for map markers.",
    parameters: searchAssetsByTypeSchema,
  },
  getClimateTimeSeries: {
    name: "getClimateTimeSeries",
    description: "Get historical emissions data over time for a region. Returns time series data suitable for line or area charts.",
    parameters: getClimateTimeSeriesSchema,
  },
  answerQuestion: {
    name: "answerQuestion",
    description: "Answer general questions about climate data, emissions trends, or provide explanations. Use when the question doesn't require specific data lookup.",
    parameters: answerQuestionSchema,
  },
}

// Type exports
export type SearchTopPollutedPlacesParams = z.infer<typeof searchTopPollutedPlacesSchema>
export type GetEmissionsDataParams = z.infer<typeof getEmissionsDataSchema>
export type CompareRegionsParams = z.infer<typeof compareRegionsSchema>
export type SearchAssetsByTypeParams = z.infer<typeof searchAssetsByTypeSchema>
export type GetClimateTimeSeriesParams = z.infer<typeof getClimateTimeSeriesSchema>
export type AnswerQuestionParams = z.infer<typeof answerQuestionSchema>

