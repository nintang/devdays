import { z } from "zod"

// Function schemas for OpenAI function calling

export const searchTopPollutedPlacesSchema = z.object({
  region: z.string().describe("The region to search (state name, parish, or county)"),
  limit: z.number().default(5).describe("Number of top polluted places to return"),
  sector: z.string().optional().describe("Optional sector filter (e.g., power, transportation, manufacturing)"),
})

export const getEmissionsDataSchema = z.object({
  region: z.string().describe("The region to query (state name, country code, etc.)"),
  limit: z.number().optional().default(100).describe("Number of top emission sources to show on map (default: 100, user can request 'top 10', 'top 20', etc.)"),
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

// ========== Dashboard Helper Functions ==========

// Administrative area interface from Climate TRACE API
export interface AdminArea {
  Id: string
  Name: string
  Type: string
  Country?: string
  State?: string
}

// US States for comparison (these are well-known and don't change)
export const US_STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut',
  'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa',
  'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan',
  'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire',
  'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio',
  'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota',
  'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia',
  'Wisconsin', 'Wyoming'
]

// Sector color mapping for consistent visualization
export const SECTOR_COLORS: Record<string, string> = {
  'electricity-generation': 'hsl(var(--chart-1))',
  'power': 'hsl(var(--chart-1))',
  'transportation': 'hsl(var(--chart-2))',
  'manufacturing': 'hsl(var(--chart-3))',
  'oil-and-gas': 'hsl(var(--chart-4))',
  'petroleum-refining': 'hsl(var(--chart-4))',
  'chemicals': 'hsl(var(--chart-5))',
  'agriculture': 'hsl(22 91% 55%)',
  'forestry-and-land-use': 'hsl(142 71% 45%)',
  'buildings': 'hsl(280 65% 60%)',
  'waste': 'hsl(340 82% 52%)',
  'other': 'hsl(var(--muted-foreground))',
}

// Asset type interface
export interface Asset {
  id?: string
  Id?: string
  name?: string
  Name?: string
  properties?: {
    name?: string
    sector?: string
  }
  Sector?: string
  Centroid?: {
    Geometry?: number[]
  }
  geometry?: {
    coordinates?: number[]
  }
  Geometry?: {
    coordinates?: number[]
  }
  emissions?: Array<{
    quantity?: number
  }>
  EmissionsSummary?: Array<{
    EmissionsQuantity?: number
  }>
}

// Helper to extract emissions from asset
export function getAssetEmissions(asset: Asset): number {
  return asset.emissions?.[0]?.quantity || 
         asset.EmissionsSummary?.[0]?.EmissionsQuantity || 
         0
}

// Helper to extract coordinates from asset
export function getAssetCoordinates(asset: Asset): [number, number] {
  let coords = [0, 0]
  if (asset.Centroid?.Geometry && Array.isArray(asset.Centroid.Geometry)) {
    coords = asset.Centroid.Geometry
  } else if (asset.geometry?.coordinates) {
    coords = asset.geometry.coordinates
  } else if (asset.Geometry?.coordinates) {
    coords = asset.Geometry.coordinates
  }
  return coords as [number, number]
}

// Helper to extract asset name
export function getAssetName(asset: Asset): string {
  return asset.properties?.name || asset.Name || asset.name || "Unknown"
}

// Helper to extract asset sector
export function getAssetSector(asset: Asset): string {
  return asset.Sector || asset.properties?.sector || 'other'
}

// No need for manual region filtering - use API's admin_id parameter instead
// The Climate TRACE API handles geographic filtering natively

// Calculate total emissions from assets
export function calculateTotalEmissions(assets: Asset[]): number {
  return assets.reduce((sum, asset) => sum + getAssetEmissions(asset), 0)
}

// Group assets by sector and sum emissions
export interface SectorBreakdown {
  sector: string
  emissions: number
  assetCount: number
  color: string
}

export function getSectorBreakdown(assets: Asset[]): SectorBreakdown[] {
  const sectorMap = new Map<string, { emissions: number; count: number }>()
  
  assets.forEach((asset) => {
    const sector = getAssetSector(asset)
    const emissions = getAssetEmissions(asset)
    const current = sectorMap.get(sector) || { emissions: 0, count: 0 }
    sectorMap.set(sector, {
      emissions: current.emissions + emissions,
      count: current.count + 1
    })
  })
  
  return Array.from(sectorMap.entries())
    .map(([sector, data]) => ({
      sector,
      emissions: data.emissions,
      assetCount: data.count,
      color: SECTOR_COLORS[sector.toLowerCase()] || SECTOR_COLORS.other
    }))
    .sort((a, b) => b.emissions - a.emissions)
}

// Calculate CCUS opportunity (40-50% of stationary source emissions)
export function calculateCCUSOpportunity(assets: Asset[]): number {
  const stationarySectors = [
    'electricity-generation', 'power', 'petroleum-refining', 
    'oil-and-gas', 'chemicals', 'manufacturing'
  ]
  
  const stationaryEmissions = assets
    .filter((asset) => {
      const sector = getAssetSector(asset).toLowerCase()
      return stationarySectors.some(s => sector.includes(s))
    })
    .reduce((sum, asset) => sum + getAssetEmissions(asset), 0)
  
  // Assume 45% capture potential
  return stationaryEmissions * 0.45
}

// Format emissions number (tons to millions of tons)
export function formatEmissions(emissions: number | undefined | null): string {
  if (emissions === undefined || emissions === null || isNaN(emissions)) {
    return '0'
  }
  const millionTons = emissions / 1_000_000
  if (millionTons >= 1) {
    return `${millionTons.toFixed(2)}M`
  } else if (emissions >= 1000) {
    return `${(emissions / 1000).toFixed(1)}K`
  }
  return emissions.toFixed(0)
}

// Format large numbers with commas
export function formatNumber(num: number): string {
  return new Intl.NumberFormat('en-US').format(Math.round(num))
}

