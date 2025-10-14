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

    // Validate messages
    if (!messages || !Array.isArray(messages)) {
      return new Response(JSON.stringify({ error: "Invalid messages format" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      })
    }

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

Important limitations:
- Time series data shows current emission totals (not historical year-by-year changes) due to API constraints
- When users ask for trends over time, explain that the chart shows current emission levels

Response formatting:
- Format all responses in clean, readable markdown
- Use headers (##, ###) to organize information
- Use bullet points (-, •) for lists
- Use **bold** for key metrics and numbers
- Use emoji icons (📊, 🌫️, ✅, 🎯, etc.) to make content scannable
- Never return raw JSON to the user - always format as readable text
- When providing analysis, structure it with clear sections:
  - Summary
  - Key Facts
  - Emissions Data
  - Air Quality
  - Mitigation Programs
  - Reduction Targets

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
              // Fetch assets and filter by region (more accurate than aggregated emissions)
              const response = await getAssets({
                query: {
                  countries: [STATE_TO_COUNTRY],
                  limit: 500,
                  sectors: sector ? [sector as any] : undefined,
                }
              })

              if (response.error || !response.data) {
                return { error: "Failed to fetch emissions data", metrics: [] }
              }

              // Ensure data is an array
              let assetsData = response.data
              if (!Array.isArray(assetsData)) {
                if ((assetsData as any).assets) {
                  assetsData = (assetsData as any).assets
                } else {
                  return { error: "Invalid data structure", metrics: [] }
                }
              }

              // Filter by state boundaries if specified
              let filteredAssets = assetsData.filter((asset: any) => asset.properties?.name || asset.Name)
              
              if (region && region !== STATE_TO_COUNTRY && US_STATE_BOUNDS[region]) {
                filteredAssets = filteredAssets.filter((asset: any) => {
                  const coords = asset.Centroid?.Geometry || asset.geometry?.coordinates || asset.Geometry?.coordinates
                  return coords && isInState(coords, region)
                })
                console.log(`Emissions stats for ${region}: ${filteredAssets.length} assets found`)
              }

              // Calculate totals from filtered assets
              const totalEmissions = filteredAssets.reduce((sum: number, asset: any) => {
                const emissions = asset.emissions?.[0]?.quantity || asset.EmissionsSummary?.[0]?.EmissionsQuantity || 0
                return sum + emissions
              }, 0)

              // Group by sector for breakdown
              const sectorBreakdown = new Map<string, number>()
              filteredAssets.forEach((asset: any) => {
                const sectorName = asset.Sector || asset.properties?.sector || 'Unknown'
                const emissions = asset.emissions?.[0]?.quantity || asset.EmissionsSummary?.[0]?.EmissionsQuantity || 0
                const current = sectorBreakdown.get(sectorName) || 0
                sectorBreakdown.set(sectorName, current + emissions)
              })

              const breakdown = Array.from(sectorBreakdown.entries())
                .map(([sector, emissions]) => ({
                  Sector: sector,
                  Emissions: emissions,
                  AssetCount: 0,
                }))
                .sort((a, b) => b.Emissions - a.Emissions)
                .slice(0, 5)

              // Prepare location data for map visualization
              const locations = filteredAssets.map((asset: any) => {
                let coords = [0, 0]
                if (asset.Centroid?.Geometry && Array.isArray(asset.Centroid.Geometry)) {
                  coords = asset.Centroid.Geometry
                } else if (asset.geometry?.coordinates) {
                  coords = asset.geometry.coordinates
                } else if (asset.Geometry?.coordinates) {
                  coords = asset.Geometry.coordinates
                }

                return {
                  id: asset.id || asset.Id || Math.random().toString(),
                  name: asset.properties?.name || asset.Name || "Unknown",
                  coordinates: coords,
                  emissions: asset.emissions?.[0]?.quantity || asset.EmissionsSummary?.[0]?.EmissionsQuantity || 0,
                  sector: asset.Sector || asset.properties?.sector || 'Unknown',
                  properties: asset.properties || asset
                }
              }).filter((loc: any) => loc.coordinates[0] !== 0 && loc.coordinates[1] !== 0)

              return {
                region,
                totalEmissions,
                assetCount: filteredAssets.length,
                year,
                sector,
                breakdown,
                locations,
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
              // Fetch assets once for all regions (more efficient)
              const response = await getAssets({
                query: {
                  countries: [STATE_TO_COUNTRY],
                  limit: 500,
                  sectors: sector ? [sector as any] : undefined,
                }
              })

              if (response.error || !response.data) {
                return { error: "Failed to fetch emissions data", comparisonData: [] }
              }

              // Ensure data is an array
              let assetsData = response.data
              if (!Array.isArray(assetsData)) {
                if ((assetsData as any).assets) {
                  assetsData = (assetsData as any).assets
                } else {
                  return { error: "Invalid data structure", comparisonData: [] }
                }
              }

              // Calculate emissions for each region
              const comparisonData = regions.map((region: string) => {
                // Filter assets to this region
                let regionAssets = assetsData.filter((asset: any) => asset.properties?.name || asset.Name)
                
                if (region && region !== STATE_TO_COUNTRY && US_STATE_BOUNDS[region]) {
                  regionAssets = regionAssets.filter((asset: any) => {
                    const coords = asset.Centroid?.Geometry || asset.geometry?.coordinates || asset.Geometry?.coordinates
                    return coords && isInState(coords, region)
                  })
                }

                // Sum up emissions for this region
                const totalEmissions = regionAssets.reduce((sum: number, asset: any) => {
                  const emissions = asset.emissions?.[0]?.quantity || asset.EmissionsSummary?.[0]?.EmissionsQuantity || 0
                  return sum + emissions
                }, 0)

                console.log(`${region}: ${regionAssets.length} assets, ${totalEmissions} total emissions`)

                // Simple trend calculation (simplified for now)
                const trend: "up" | "down" | "stable" = "stable"

                return {
                  region,
                  value: totalEmissions,
                  trend
                }
              })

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

              // Try to filter by asset type based on sector
              if (assetType) {
                const assetTypeLower = assetType.toLowerCase()
                filteredAssets = filteredAssets.filter((asset: any) => {
                  const sector = (asset.Sector || asset.properties?.sector || '').toLowerCase()
                  const assetTypeField = (asset.AssetType || '').toLowerCase()
                  const name = (asset.Name || asset.properties?.name || '').toLowerCase()
                  
                  // Map common asset type queries to sectors
                  if (assetTypeLower.includes('power') || assetTypeLower.includes('electricity')) {
                    return sector.includes('electricity') || sector.includes('power')
                  }
                  if (assetTypeLower.includes('refiner')) {
                    return sector.includes('refin') || name.includes('refin')
                  }
                  if (assetTypeLower.includes('chemical') || assetTypeLower.includes('factory')) {
                    return sector.includes('chemical')
                  }
                  if (assetTypeLower.includes('oil') || assetTypeLower.includes('gas')) {
                    return sector.includes('oil') || sector.includes('gas')
                  }
                  
                  // Fallback: check if asset type or sector matches
                  return sector.includes(assetTypeLower) || assetTypeField.includes(assetTypeLower) || name.includes(assetTypeLower)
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

              // Fetch assets once and filter by region + calculate emissions per year
              const response = await getAssets({
                query: {
                  countries: [STATE_TO_COUNTRY],
                  limit: 500,
                  sectors: sector ? [sector as any] : undefined,
                }
              })

              if (response.error || !response.data) {
                return { error: "Failed to fetch time series data", data: [] }
              }

              // Ensure data is an array
              let assetsData = response.data
              if (!Array.isArray(assetsData)) {
                if ((assetsData as any).assets) {
                  assetsData = (assetsData as any).assets
                } else {
                  return { error: "Invalid data structure", data: [] }
                }
              }

              // Filter by state boundaries if specified
              let filteredAssets = assetsData.filter((asset: any) => asset.properties?.name || asset.Name)
              
              if (region && region !== STATE_TO_COUNTRY && US_STATE_BOUNDS[region]) {
                filteredAssets = filteredAssets.filter((asset: any) => {
                  const coords = asset.Centroid?.Geometry || asset.geometry?.coordinates || asset.Geometry?.coordinates
                  return coords && isInState(coords, region)
                })
              }

              console.log(`Time series: Found ${filteredAssets.length} assets in ${region}`)

              // For time series, we'll use the current total emissions as a baseline
              // and show the same value for each year (since API doesn't provide year breakdown)
              const totalEmissions = filteredAssets.reduce((sum: number, asset: any) => {
                const emissions = asset.emissions?.[0]?.quantity || asset.EmissionsSummary?.[0]?.EmissionsQuantity || 0
                return sum + emissions
              }, 0)

              // Create time series with the current total
              // Note: This is a limitation - API doesn't provide historical year-by-year data
              const timeSeriesData = years.map(year => ({
                year,
                value: totalEmissions, // Same value for all years (current snapshot)
                label: year.toString()
              }))

              return {
                region,
                startYear,
                endYear,
                data: timeSeriesData,
                sector,
                totalDataPoints: filteredAssets.length,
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

