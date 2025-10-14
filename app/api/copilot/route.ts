import { openai } from "@ai-sdk/openai"
import { streamText, convertToCoreMessages } from "ai"
import { z } from "zod"
import { 
  searchTopPollutedPlacesSchema,
  getEmissionsDataSchema,
  compareRegionsSchema,
  searchAssetsByTypeSchema,
  getClimateTimeSeriesSchema,
  answerQuestionSchema,
} from "@/lib/utils/climate-functions"
import { getAssets, getAssetEmissions, searchAdmins } from "@/lib/api"

export const maxDuration = 30

// Helper to map state names to country codes (USA focus)
const STATE_TO_COUNTRY = "USA" as const

// US State bounding boxes for geographic filtering
const US_STATE_BOUNDS: Record<string, { west: number; east: number; south: number; north: number }> = {
  'Alabama': { west: -88.473, east: -84.889, south: 30.144, north: 35.008 },
  'Alaska': { west: -179.148, east: 179.778, south: 51.214, north: 71.365 },
  'Arizona': { west: -114.818, east: -109.045, south: 31.332, north: 37.004 },
  'Arkansas': { west: -94.618, east: -89.644, south: 33.004, north: 36.499 },
  'California': { west: -124.409, east: -114.131, south: 32.534, north: 42.01 },
  'Colorado': { west: -109.060, east: -102.041, south: 36.993, north: 41.003 },
  'Connecticut': { west: -73.728, east: -71.787, south: 40.980, north: 42.050 },
  'Delaware': { west: -75.789, east: -75.049, south: 38.451, north: 39.839 },
  'Florida': { west: -87.635, east: -80.031, south: 24.521, north: 31.001 },
  'Georgia': { west: -85.605, east: -80.840, south: 30.356, north: 35.000 },
  'Hawaii': { west: -178.334, east: -154.806, south: 18.910, north: 28.402 },
  'Idaho': { west: -117.243, east: -111.043, south: 41.988, north: 49.001 },
  'Illinois': { west: -91.513, east: -87.495, south: 36.970, north: 42.508 },
  'Indiana': { west: -88.098, east: -84.784, south: 37.771, north: 41.761 },
  'Iowa': { west: -96.639, east: -90.140, south: 40.375, north: 43.501 },
  'Kansas': { west: -102.052, east: -94.589, south: 36.993, north: 40.003 },
  'Kentucky': { west: -89.571, east: -81.965, south: 36.497, north: 39.147 },
  'Louisiana': { west: -94.043, east: -88.817, south: 28.928, north: 33.019 },
  'Maine': { west: -71.084, east: -66.885, south: 42.977, north: 47.460 },
  'Maryland': { west: -79.487, east: -75.049, south: 37.886, north: 39.723 },
  'Massachusetts': { west: -73.508, east: -69.928, south: 41.187, north: 42.887 },
  'Michigan': { west: -90.418, east: -82.413, south: 41.696, north: 48.306 },
  'Minnesota': { west: -97.239, east: -89.491, south: 43.500, north: 49.384 },
  'Mississippi': { west: -91.655, east: -88.098, south: 30.146, north: 34.996 },
  'Missouri': { west: -95.774, east: -89.099, south: 35.995, north: 40.613 },
  'Montana': { west: -116.050, east: -104.039, south: 44.358, north: 49.001 },
  'Nebraska': { west: -104.053, east: -95.308, south: 39.999, north: 43.001 },
  'Nevada': { west: -120.006, east: -114.040, south: 35.002, north: 42.002 },
  'New Hampshire': { west: -72.557, east: -70.575, south: 42.697, north: 45.305 },
  'New Jersey': { west: -75.563, east: -73.894, south: 38.788, north: 41.357 },
  'New Mexico': { west: -109.050, east: -103.002, south: 31.332, north: 37.000 },
  'New York': { west: -79.762, east: -71.856, south: 40.496, north: 45.016 },
  'North Carolina': { west: -84.322, east: -75.460, south: 33.842, north: 36.588 },
  'North Dakota': { west: -104.049, east: -96.554, south: 45.935, north: 49.000 },
  'Ohio': { west: -84.820, east: -80.519, south: 38.403, north: 41.978 },
  'Oklahoma': { west: -103.002, east: -94.431, south: 33.616, north: 37.002 },
  'Oregon': { west: -124.566, east: -116.463, south: 41.992, north: 46.292 },
  'Pennsylvania': { west: -80.519, east: -74.690, south: 39.720, north: 42.269 },
  'Rhode Island': { west: -71.862, east: -71.120, south: 41.146, north: 42.019 },
  'South Carolina': { west: -83.354, east: -78.541, south: 32.034, north: 35.215 },
  'South Dakota': { west: -104.058, east: -96.436, south: 42.480, north: 45.945 },
  'Tennessee': { west: -90.310, east: -81.647, south: 34.983, north: 36.678 },
  'Texas': { west: -106.646, east: -93.508, south: 25.837, north: 36.5 },
  'Utah': { west: -114.053, east: -109.041, south: 36.997, north: 42.001 },
  'Vermont': { west: -73.438, east: -71.465, south: 42.727, north: 45.017 },
  'Virginia': { west: -83.675, east: -75.242, south: 36.541, north: 39.466 },
  'Washington': { west: -124.763, east: -116.915, south: 45.544, north: 49.002 },
  'West Virginia': { west: -82.644, east: -77.719, south: 37.202, north: 40.638 },
  'Wisconsin': { west: -92.889, east: -86.805, south: 42.492, north: 47.080 },
  'Wyoming': { west: -111.056, east: -104.052, south: 40.995, north: 45.006 },
}

// Helper to check if coordinates are within state bounds
function isInState(coords: number[], stateName: string): boolean {
  const bounds = US_STATE_BOUNDS[stateName]
  if (!bounds || !coords || coords.length < 2) return false
  
  const [lon, lat] = coords
  return lon >= bounds.west && lon <= bounds.east && 
         lat >= bounds.south && lat <= bounds.north
}

export async function POST(req: Request) {
  try {
    const { messages, selectedState } = await req.json()

    // Deduplicate messages to prevent OpenAI API errors
    // Track seen message IDs and tool call IDs to avoid duplicates
    const seenIds = new Set<string>()
    const deduplicatedMessages = messages.filter((msg: any) => {
      // Create a unique identifier for this message
      const msgId = msg.id || JSON.stringify(msg)
      
      if (seenIds.has(msgId)) {
        return false // Skip duplicate
      }
      
      seenIds.add(msgId)
      return true
    })

    const result = streamText({
      model: openai("gpt-4o-mini"),
      messages: convertToCoreMessages(deduplicatedMessages),
      system: `You are a climate data assistant helping users explore emissions and environmental data.
      
Current context:
- Selected region: ${selectedState || "None"}
- Data source: Climate TRACE API
- Focus: US states, counties, and parishes

Your role:
1. Help users discover climate and emissions data through natural language queries
2. Call appropriate functions to fetch and visualize data
3. Provide clear, accurate explanations of climate data
4. Suggest relevant follow-up questions

When calling functions:
- Use the selectedState context when relevant
- For location searches, return actual coordinates for map visualization
- For emissions data, provide both raw numbers and context
- For comparisons, structure data for clear chart visualization

Be concise but informative. Focus on actionable insights.`,
      tools: {
        searchTopPollutedPlaces: {
          description: "Find the most polluted locations in a region based on emissions data. Returns a list of places with coordinates for map visualization.",
          inputSchema: searchTopPollutedPlacesSchema,
          execute: async ({ region, limit, sector }) => {
            try {
              // Fetch more assets than needed since we'll filter by coordinates
              const response = await getAssets({
                query: {
                  countries: [STATE_TO_COUNTRY],
                  limit: 500, // Get more assets to filter from
                  sectors: sector ? [sector as any] : undefined,
                }
              })

              if (response.error || !response.data) {
                return { error: "Failed to fetch emissions data", locations: [] }
              }

              // Ensure data is an array
              let assetsData = response.data
              if (!Array.isArray(assetsData)) {
                console.log("Response data structure:", JSON.stringify(response.data).substring(0, 200))
                // If data has an 'assets' or 'results' property, use that
                if ((assetsData as any).assets) {
                  assetsData = (assetsData as any).assets
                } else if ((assetsData as any).results) {
                  assetsData = (assetsData as any).results
                } else {
                  return { error: "Invalid data structure", locations: [] }
                }
              }

              // Filter by state boundaries if a specific region is requested
              let filteredAssets = assetsData.filter((asset: any) => asset.properties?.name || asset.Name)
              
              if (region && region !== STATE_TO_COUNTRY && US_STATE_BOUNDS[region]) {
                filteredAssets = filteredAssets.filter((asset: any) => {
                  // Check if asset's centroid is within the state bounds
                  const coords = asset.Centroid?.Geometry || asset.geometry?.coordinates || asset.Geometry?.coordinates
                  return coords && isInState(coords, region)
                })
                console.log(`Filtered to ${filteredAssets.length} assets within ${region} boundaries`)
              }
              
              // Sort by emissions and take top N
              const sortedAssets = filteredAssets
                .sort((a: any, b: any) => {
                  const aEmissions = a.emissions?.[0]?.quantity || a.EmissionsSummary?.[0]?.EmissionsQuantity || 0
                  const bEmissions = b.emissions?.[0]?.quantity || b.EmissionsSummary?.[0]?.EmissionsQuantity || 0
                  return bEmissions - aEmissions
                })
                .slice(0, limit || 5)

              const locations = sortedAssets.map((asset: any) => {
                // Extract coordinates from various possible locations in the response
                let coords = [0, 0]
                if (asset.Centroid?.Geometry && Array.isArray(asset.Centroid.Geometry)) {
                  coords = asset.Centroid.Geometry
                } else if (asset.geometry?.coordinates) {
                  coords = asset.geometry.coordinates
                } else if (asset.Geometry?.coordinates) {
                  coords = asset.Geometry.coordinates
                }
                
                return {
                  id: asset.id || asset.Id,
                  name: asset.properties?.name || asset.Name || "Unknown",
                  coordinates: coords,
                  emissions: asset.emissions?.[0]?.quantity || asset.EmissionsSummary?.[0]?.EmissionsQuantity || 0,
                  sector: asset.properties?.sector || asset.Sector,
                  properties: asset.properties || asset
                }
              })

              return {
                locations,
                total: locations.length,
                region,
              }
            } catch (error) {
              console.error("Error in searchTopPollutedPlaces:", error)
              return { error: "Failed to fetch data", locations: [] }
            }
          }
        },
        getEmissionsData: {
          description: "Get emissions statistics and metrics for a specific region. Returns key statistics like total emissions, sector breakdown.",
          inputSchema: getEmissionsDataSchema,
          execute: async ({ region, year, sector, gas }) => {
            try {
              const response = await getAssetEmissions({
                query: {
                  countries: [STATE_TO_COUNTRY],
                  years: year ? [year] : undefined,
                  sectors: sector ? [sector as any] : undefined,
                  gas: gas as any,
                }
              })

              if (response.error || !response.data) {
                return { error: "Failed to fetch emissions data", metrics: [] }
              }

              const data = response.data as any[]
              const totalEmissions = data.reduce((sum: number, item: any) => sum + (item.Emissions || 0), 0)
              const assetCount = data.reduce((sum: number, item: any) => sum + (item.AssetCount || 0), 0)

              return {
                region,
                totalEmissions,
                assetCount,
                year,
                sector,
                breakdown: data.slice(0, 5),
              }
            } catch (error) {
              console.error("Error in getEmissionsData:", error)
              return { error: "Failed to fetch emissions data", metrics: [] }
            }
          }
        },
        compareRegions: {
          description: "Compare climate and emissions data between multiple regions. Returns comparison data suitable for charts.",
          inputSchema: compareRegionsSchema,
          execute: async ({ regions, metric, years, sector }) => {
            try {
              // Fetch data for each region
              const comparisonData = await Promise.all(
                regions.map(async (region: string) => {
                  const response = await getAssetEmissions({
                    query: {
                      countries: [STATE_TO_COUNTRY],
                      years: years ? [years[0]] : undefined,
                      sectors: sector ? [sector as any] : undefined,
                    }
                  })

                  if (response.error || !response.data) {
                    return {
                      region,
                      value: 0,
                      trend: "unknown" as const
                    }
                  }

                  const data = response.data as any[]
                  const totalEmissions = data.reduce((sum: number, item: any) => 
                    sum + (item.Emissions || 0), 0
                  )

                  // Calculate trend if multiple years provided
                  let trend: "up" | "down" | "stable" = "stable"
                  if (years && years.length >= 2) {
                    const firstYearResponse = await getAssetEmissions({
                      query: {
                        countries: [STATE_TO_COUNTRY],
                        years: [years[0]],
                        sectors: sector ? [sector as any] : undefined,
                      }
                    })
                    const lastYearResponse = await getAssetEmissions({
                      query: {
                        countries: [STATE_TO_COUNTRY],
                        years: [years[years.length - 1]],
                        sectors: sector ? [sector as any] : undefined,
                      }
                    })

                    if (firstYearResponse.data && lastYearResponse.data) {
                      const firstTotal = (firstYearResponse.data as any[]).reduce(
                        (sum: number, item: any) => sum + (item.Emissions || 0), 0
                      )
                      const lastTotal = (lastYearResponse.data as any[]).reduce(
                        (sum: number, item: any) => sum + (item.Emissions || 0), 0
                      )
                      
                      const percentChange = ((lastTotal - firstTotal) / firstTotal) * 100
                      if (Math.abs(percentChange) < 5) {
                        trend = "stable"
                      } else if (percentChange > 0) {
                        trend = "up"
                      } else {
                        trend = "down"
                      }
                    }
                  }

                  return {
                    region,
                    value: totalEmissions,
                    trend
                  }
                })
              )

              return {
                regions,
                metric,
                comparisonData
              }
            } catch (error) {
              console.error("Error in compareRegions:", error)
              return { error: "Failed to compare regions", comparisonData: [] }
            }
          }
        },
        searchAssetsByType: {
          description: "Search for specific types of emission sources (power plants, factories, etc.) in a region.",
          inputSchema: searchAssetsByTypeSchema,
          execute: async ({ region, assetType, limit, sector }) => {
            try {
              const response = await getAssets({
                query: {
                  countries: [STATE_TO_COUNTRY],
                  limit: 500, // Get more assets to filter from
                  sectors: sector ? [sector as any] : undefined,
                }
              })

              if (response.error || !response.data) {
                return { error: "Failed to fetch assets", assets: [] }
              }

              // Ensure data is an array
              let assetsData = response.data
              if (!Array.isArray(assetsData)) {
                // If data has an 'assets' or 'results' property, use that
                if ((assetsData as any).assets) {
                  assetsData = (assetsData as any).assets
                } else if ((assetsData as any).results) {
                  assetsData = (assetsData as any).results
                } else {
                  return { error: "Invalid data structure", assets: [] }
                }
              }

              // Filter by state boundaries if a specific region is requested
              let filteredAssets = assetsData.filter((asset: any) => asset.properties?.name || asset.Name)
              
              if (region && region !== STATE_TO_COUNTRY && US_STATE_BOUNDS[region]) {
                filteredAssets = filteredAssets.filter((asset: any) => {
                  const coords = asset.Centroid?.Geometry || asset.geometry?.coordinates || asset.Geometry?.coordinates
                  return coords && isInState(coords, region)
                })
              }
              
              const assets = filteredAssets
                .slice(0, limit || 10)
                .map((asset: any) => {
                  // Extract coordinates from various possible locations
                  let coords = [0, 0]
                  if (asset.Centroid?.Geometry && Array.isArray(asset.Centroid.Geometry)) {
                    coords = asset.Centroid.Geometry
                  } else if (asset.geometry?.coordinates) {
                    coords = asset.geometry.coordinates
                  } else if (asset.Geometry?.coordinates) {
                    coords = asset.Geometry.coordinates
                  }
                  
                  return {
                    id: asset.id || asset.Id,
                    name: asset.properties?.name || asset.Name || "Unknown",
                    coordinates: coords,
                    emissions: asset.emissions?.[0]?.quantity || asset.EmissionsSummary?.[0]?.EmissionsQuantity || 0,
                    sector: asset.properties?.sector || asset.Sector,
                    type: assetType,
                  }
                })

              return { assets, region, assetType }
            } catch (error) {
              console.error("Error in searchAssetsByType:", error)
              return { error: "Failed to fetch assets", assets: [] }
            }
          }
        },
        getClimateTimeSeries: {
          description: "Get historical emissions data over time for a region. Returns time series data suitable for charts.",
          inputSchema: getClimateTimeSeriesSchema,
          execute: async ({ region, startYear, endYear, sector, gas }) => {
            try {
              const years = Array.from(
                { length: endYear - startYear + 1 }, 
                (_, i) => startYear + i
              )

              // Fetch data for all years at once
              const response = await getAssetEmissions({
                query: {
                  countries: [STATE_TO_COUNTRY],
                  years,
                  sectors: sector ? [sector as any] : undefined,
                  gas: gas as any,
                }
              })

              if (response.error || !response.data) {
                return { error: "Failed to fetch time series data", data: [] }
              }

              const apiData = response.data as any[]

              // Group emissions by year
              const emissionsByYear = new Map<number, number>()
              
              apiData.forEach((item: any) => {
                const year = item.Year || item.year
                const emissions = item.Emissions || item.emissions || 0
                
                if (year) {
                  const currentTotal = emissionsByYear.get(year) || 0
                  emissionsByYear.set(year, currentTotal + emissions)
                }
              })

              // Transform data into time series format
              const timeSeriesData = years.map(year => ({
                year,
                value: emissionsByYear.get(year) || 0,
                label: year.toString()
              }))

              return {
                region,
                startYear,
                endYear,
                data: timeSeriesData,
                sector,
                totalDataPoints: apiData.length,
              }
            } catch (error) {
              console.error("Error in getClimateTimeSeries:", error)
              return { error: "Failed to fetch time series", data: [] }
            }
          }
        },
        answerQuestion: {
          description: "Answer general questions about climate data, emissions trends, or provide explanations.",
          inputSchema: answerQuestionSchema,
          execute: async ({ question, context }) => {
            // This tool doesn't fetch data, it's for the LLM to formulate answers
            return {
              question,
              needsData: false,
              contextUsed: !!context
            }
          }
        }
      },
    })

    return result.toUIMessageStreamResponse()
  } catch (error) {
    console.error("Error in copilot API route:", error)
    return new Response(JSON.stringify({ error: "Failed to process request" }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    })
  }
}

