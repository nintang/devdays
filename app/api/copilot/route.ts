import { openai } from "@ai-sdk/openai"
import { streamText, convertToCoreMessages } from "ai"
import { 
  searchTopPollutedPlacesSchema,
  getEmissionsDataSchema,
  compareRegionsSchema,
  searchAssetsByTypeSchema,
  getClimateTimeSeriesSchema,
  answerQuestionSchema,
} from "@/lib/utils/climate-functions"
import { sourcesRanked, sourceById, adminAreaSearch } from "@/lib/api"

export const maxDuration = 30

// Helper to map state names to country codes (USA focus)
const STATE_TO_COUNTRY = "USA" as const

// Cache for US state gadmIds to avoid repeated API calls
const stateGadmIdCache: Map<string, string> = new Map()

// Helper to get gadmId for a US state
async function getStateGadmId(stateName: string): Promise<string | undefined> {
  // Check cache first
  const cacheKey = stateName.toLowerCase()
  if (stateGadmIdCache.has(cacheKey)) {
    const cachedId = stateGadmIdCache.get(cacheKey)
    console.log(`Using cached gadmId for ${stateName}: ${cachedId}`)
    return cachedId
  }
  
  try {
    // Search for the specific state by name
    const response = await adminAreaSearch({
      query: {
        name: stateName,
        level: 1,  // States are level 1
        limit: 10
      }
    })
    
    if (response.data && Array.isArray(response.data) && response.data.length > 0) {
      // Find the best match (should be first result, but verify it's in USA)
      const usState = response.data.find(area => 
        area.level_0_id === 'USA' && 
        area.name?.toLowerCase().includes(stateName.toLowerCase())
      )
      
      if (usState && usState.id) {
        console.log(`Found state: ${usState.name} with gadmId: ${usState.id}`)
        // Cache the result
        stateGadmIdCache.set(cacheKey, usState.id)
        return usState.id
      } else {
        console.warn(`State not found in USA: ${stateName}`)
        return undefined
      }
    } else {
      console.error(`No results found for state: ${stateName}`)
      return undefined
    }
  } catch (err) {
    console.error(`Failed to search for state ${stateName}:`, err)
    return undefined
  }
}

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

// State abbreviation mapping
const STATE_ABBREVIATIONS: Record<string, string> = {
  'al': 'Alabama', 'ak': 'Alaska', 'az': 'Arizona', 'ar': 'Arkansas',
  'ca': 'California', 'co': 'Colorado', 'ct': 'Connecticut', 'de': 'Delaware',
  'fl': 'Florida', 'ga': 'Georgia', 'hi': 'Hawaii', 'id': 'Idaho',
  'il': 'Illinois', 'in': 'Indiana', 'ia': 'Iowa', 'ks': 'Kansas',
  'ky': 'Kentucky', 'la': 'Louisiana', 'me': 'Maine', 'md': 'Maryland',
  'ma': 'Massachusetts', 'mi': 'Michigan', 'mn': 'Minnesota', 'ms': 'Mississippi',
  'mo': 'Missouri', 'mt': 'Montana', 'ne': 'Nebraska', 'nv': 'Nevada',
  'nh': 'New Hampshire', 'nj': 'New Jersey', 'nm': 'New Mexico', 'ny': 'New York',
  'nc': 'North Carolina', 'nd': 'North Dakota', 'oh': 'Ohio', 'ok': 'Oklahoma',
  'or': 'Oregon', 'pa': 'Pennsylvania', 'ri': 'Rhode Island', 'sc': 'South Carolina',
  'sd': 'South Dakota', 'tn': 'Tennessee', 'tx': 'Texas', 'ut': 'Utah',
  'vt': 'Vermont', 'va': 'Virginia', 'wa': 'Washington', 'wv': 'West Virginia',
  'wi': 'Wisconsin', 'wy': 'Wyoming'
}

// Normalize region name to match US_STATE_BOUNDS keys
function normalizeRegion(region: string): string | null {
  if (!region) return null
  
  // Try exact match first (for proper case like "Louisiana")
  if (region in US_STATE_BOUNDS) {
    return region
  }
  
  // Try case-insensitive match
  const lowerRegion = region.toLowerCase()
  
  // Check if it's an abbreviation
  if (lowerRegion.length === 2 && lowerRegion in STATE_ABBREVIATIONS) {
    return STATE_ABBREVIATIONS[lowerRegion]
  }
  
  // Try case-insensitive match against all keys
  for (const key in US_STATE_BOUNDS) {
    if (key.toLowerCase() === lowerRegion) {
      return key
    }
  }
  
  // Try to match partial names (e.g., "new york" -> "New York")
  const titleCased = region
    .split(/\s+/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
  
  if (titleCased in US_STATE_BOUNDS) {
    return titleCased
  }
  
  return null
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

    // Validate message structure
    if (messages.length === 0) {
      return new Response(JSON.stringify({ error: "Messages array is empty" }), {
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

    // Additional validation before converting
    if (!deduplicatedMessages || deduplicatedMessages.length === 0) {
      console.error("No messages after deduplication")
      return new Response(JSON.stringify({ error: "No valid messages found" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      })
    }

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

**Default behavior for emissions queries:**
- By default, show top 100 emission sources on the map
- If user asks for "top 10" or "top 20", set limit parameter accordingly
- Always mention how many sources are being displayed (e.g., "Showing top 100 emission sources...")

**Support for "top N" queries:**
- "Emissions in Louisiana" → shows top 100 sources (default)
- "Top 10 emissions in Louisiana" → shows top 10 sources
- "Show me the 5 biggest polluters in Texas" → shows top 5 sources
- Extract the number from user's query and pass as limit parameter

Important notes:
- Region names are flexible: accepts "Louisiana", "louisiana", "LA", or "Louisiana"
- Time series data shows current emission totals (not historical year-by-year changes) due to API constraints
- When users ask for trends over time, explain that the chart shows current emission levels
- Each emission source will appear as a colored marker on the map (color-coded by sector)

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
              // Normalize region name to handle case variations and abbreviations
              const normalizedRegion = region ? normalizeRegion(region) : null
              
              // Get the gadmId for the region using the subdivisions endpoint
              let gadmId: string | undefined = undefined
              if (normalizedRegion) {
                gadmId = await getStateGadmId(normalizedRegion)
              }
              
              // Fetch sources using the gadmId for geographic filtering
              const response = await sourcesRanked({
                query: {
                  gadmId, // Use administrative area ID for filtering
                  limit: limit ? limit * 10 : 500, // Get more sources to ensure we have enough
                  sectors: sector ? [sector] : undefined,
                }
              })

              if (response.error || !response.data) {
                return { error: "Failed to fetch emissions data", locations: [] }
              }

              // v7 API returns an array of sources directly
              const sources = response.data
              if (!Array.isArray(sources)) {
                return { error: "Invalid data structure", locations: [] }
              }

              // API already filters by gadmId if provided, so sources are already filtered
              const filteredSources = sources.filter(source => source.name)
              
              // Sort by emissions (already sorted by API, but ensure it) and take top N
              const sortedSources = filteredSources
                .sort((a, b) => {
                  const aEmissions = a.emissionsQuantity || 0
                  const bEmissions = b.emissionsQuantity || 0
                  return bEmissions - aEmissions
                })
                .slice(0, limit || 5)

              // Fetch full details for top sources to get coordinates
              const locationsWithDetails = await Promise.all(
                sortedSources.map(async (source) => {
                  try {
                    // Use direct fetch instead of SDK due to path parameter bug
                    const response = await fetch(
                      `https://api.climatetrace.org/v7/sources/${source.id}`
                    )
                    
                    if (response.ok) {
                      const detailsData = await response.json()
                      
                      if (detailsData?.centroid) {
                        const centroid = detailsData.centroid
                        const lon = centroid.longitude
                        const lat = centroid.latitude
                        
                        // Validate coordinates - reject if they're null, undefined, or [0,0] (middle of ocean)
                        if (lon != null && lat != null && (lon !== 0 || lat !== 0)) {
                          console.log(`✓ Valid coords for ${source.name}: [${lon}, ${lat}]`)
                          return {
                            id: source.id!,
                            name: source.name || "Unknown",
                            coordinates: [lon, lat],
                            emissions: source.emissionsQuantity || 0,
                            sector: source.sector || "unknown",
                            properties: source
                          }
                        } else {
                          console.warn(`✗ Invalid coords for ${source.name}: [${lon}, ${lat}]`)
                        }
                      }
                    }
                  } catch (err) {
                    console.error(`Failed to fetch details for source ${source.id}:`, err)
                  }
                  
                  // Return null for facilities with no valid coordinates
                  // They will be filtered out below
                  return null
                })
              )
              
              // Filter out null entries (facilities without valid coordinates) and filter by state boundaries
              const validLocations = locationsWithDetails.filter((loc): loc is NonNullable<typeof loc> => loc !== null)
              
              console.log(`Valid locations before boundary filter: ${validLocations.length}`)
              
              const locations = normalizedRegion && normalizedRegion !== STATE_TO_COUNTRY
                ? validLocations.filter(loc => {
                    const [lon, lat] = loc.coordinates
                    const inState = isInState([lon, lat], normalizedRegion)
                    if (!inState) {
                      console.log(`Filtered out ${loc.name}: [${lon}, ${lat}] not in ${normalizedRegion}`)
                    }
                    return inState
                  })
                : validLocations
              
              console.log(`Final locations after boundary filter: ${locations.length}`)

              return {
                locations,
                total: locations.length,
                region: normalizedRegion || region,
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
          execute: async ({ region, limit = 100, year, sector, gas: _gas }) => {
            try {
              // Normalize region name to handle case variations and abbreviations
              const normalizedRegion = region ? normalizeRegion(region) : null
              
              // Get the gadmId for the region using the subdivisions endpoint
              let gadmId: string | undefined = undefined
              if (normalizedRegion) {
                gadmId = await getStateGadmId(normalizedRegion)
              }
              
              // Fetch sources and filter by region (more accurate than aggregated emissions)
              const response = await sourcesRanked({
                query: {
                  gadmId,
                  limit: 500,
                  year: year || undefined, // Use year from parameter if provided
                  sectors: sector ? [sector] : undefined,
                }
              })

              if (response.error || !response.data) {
                return { error: "Failed to fetch emissions data", metrics: [] }
              }

              // v7 API returns an array of sources directly
              const sources = response.data
              if (!Array.isArray(sources)) {
                return { error: "Invalid data structure", metrics: [] }
              }

              // API already filters by gadmId if provided
              const filteredSources = sources.filter(source => source.name)

              // Calculate totals from filtered sources
              const totalEmissions = filteredSources.reduce((sum, source) => {
                return sum + (source.emissionsQuantity || 0)
              }, 0)

              // Group by sector for breakdown
              const sectorBreakdown = new Map<string, number>()
              filteredSources.forEach((source) => {
                const sectorName = source.sector || 'Unknown'
                const emissions = source.emissionsQuantity || 0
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

              // Fetch coordinates for top N sources for map visualization (default: 100)
              const topSources = filteredSources
                .sort((a, b) => (b.emissionsQuantity || 0) - (a.emissionsQuantity || 0))
                .slice(0, limit)
              
              const locations = await Promise.all(
                topSources.map(async (source) => {
                  try {
                    // Use direct fetch instead of SDK due to path parameter bug
                    const response = await fetch(
                      `https://api.climatetrace.org/v7/sources/${source.id}`
                    )
                    if (!response.ok) {
                      console.error(`Failed to fetch source ${source.id}: ${response.status}`)
                      return null
                    }
                    
                    const detailsData = await response.json()
                    
                    if (detailsData?.centroid) {
                      const centroid = detailsData.centroid
                      const lon = centroid.longitude
                      const lat = centroid.latitude
                      
                      // Validate coordinates - reject if they're null, undefined, or [0,0]
                      if (lon != null && lat != null && (lon !== 0 || lat !== 0)) {
                        return {
                          id: source.id,
                          name: source.name || "Unknown",
                          coordinates: [lon, lat],
                          emissions: source.emissionsQuantity || 0,
                          sector: source.sector || "unknown",
                          properties: source
                        }
                      } else {
                        console.warn(`Invalid coords for ${source.name}: [${lon}, ${lat}]`)
                      }
                    }
                  } catch (err) {
                    console.error(`Failed to fetch details for source ${source.id}:`, err)
                  }
                  return null
                })
              ).then(locs => locs.filter(l => l !== null))

              return {
                region: normalizedRegion || region,
                totalEmissions,
                assetCount: filteredSources.length,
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
          execute: async ({ regions, metric, years: _years, sector }) => {
            try {
              // Fetch sources once for all regions (more efficient)
              // Note: We'll fetch for each region separately to use proper gadmId filtering
              const response = await sourcesRanked({
                query: {
                  limit: 500,
                  sectors: sector ? [sector] : undefined,
                }
              })

              if (response.error || !response.data) {
                return { error: "Failed to fetch emissions data", comparisonData: [] }
              }

              // For each region, fetch its specific data
              const comparisonData = await Promise.all(
                regions.map(async (region: string) => {
                  // Normalize region name
                  const normalizedRegion = normalizeRegion(region)
                  
                  // Get the gadmId for this region using the subdivisions endpoint
                  let gadmId: string | undefined = undefined
                  if (normalizedRegion) {
                    gadmId = await getStateGadmId(normalizedRegion)
                  }
                  
                  // Fetch sources for this specific region
                  const regionResponse = await sourcesRanked({
                    query: {
                      gadmId,
                      limit: 500,
                      sectors: sector ? [sector] : undefined,
                    }
                  })
                  
                  const regionSources = regionResponse.data || []
                  
                  // Sum up emissions for this region
                  const totalEmissions = regionSources.reduce((sum, source) => {
                    return sum + (source.emissionsQuantity || 0)
                  }, 0)

                  console.log(`${normalizedRegion || region}: ${regionSources.length} sources, ${totalEmissions} total emissions`)

                  // Simple trend calculation (simplified for now)
                  const trend: "up" | "down" | "stable" = "stable"

                  return {
                    region: normalizedRegion || region,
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
              // Normalize region name to handle case variations and abbreviations
              const normalizedRegion = region ? normalizeRegion(region) : null
              
              // Get the gadmId for the region using the subdivisions endpoint
              let gadmId: string | undefined = undefined
              if (normalizedRegion) {
                gadmId = await getStateGadmId(normalizedRegion)
              }
              
              const response = await sourcesRanked({
                query: {
                  gadmId,
                  limit: 500, // Get more sources to filter from
                  sectors: sector ? [sector] : undefined,
                }
              })

              if (response.error || !response.data) {
                return { error: "Failed to fetch sources", assets: [] }
              }

              // v7 API returns an array of sources directly
              const sources = response.data
              if (!Array.isArray(sources)) {
                return { error: "Invalid data structure", assets: [] }
              }

              // API already filters by gadmId if provided
              let filteredSources = sources.filter(source => source.name)

              // Try to filter by asset type based on sector
              if (assetType) {
                const assetTypeLower = assetType.toLowerCase()
                filteredSources = filteredSources.filter((source) => {
                  const sector = (source.sector || '').toLowerCase()
                  const sourceType = (source.sourceType || '').toLowerCase()
                  const assetTypeField = (source.assetType || '').toLowerCase()
                  const name = (source.name || '').toLowerCase()
                  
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
                  return sector.includes(assetTypeLower) || 
                         sourceType.includes(assetTypeLower) || 
                         assetTypeField.includes(assetTypeLower) || 
                         name.includes(assetTypeLower)
                })
              }
              
              // Fetch full details to get coordinates for top results
              const topSources = filteredSources.slice(0, limit || 10)
              const assetsWithCoords = await Promise.all(
                topSources.map(async (source) => {
                  try {
                    const response = await fetch(
                      `https://api.climatetrace.org/v7/sources/${source.id}`
                    )
                    
                    if (response.ok) {
                      const detailsData = await response.json()
                      
                      if (detailsData?.centroid) {
                        const lon = detailsData.centroid.longitude
                        const lat = detailsData.centroid.latitude
                        
                        // Validate coordinates
                        if (lon != null && lat != null && (lon !== 0 || lat !== 0)) {
                          return {
                            id: source.id || 0,
                            name: source.name || "Unknown",
                            coordinates: [lon, lat],
                            emissions: source.emissionsQuantity || 0,
                            sector: source.sector,
                            type: assetType,
                          }
                        }
                      }
                    }
                  } catch (err) {
                    console.error(`Failed to fetch coords for ${source.id}:`, err)
                  }
                  
                  // Return null for assets without valid coordinates
                  return null
                })
              )
              
              // Filter out nulls (assets without valid coordinates)
              const assets = assetsWithCoords.filter((a): a is NonNullable<typeof a> => a !== null)
              
              console.log(`Assets with valid coordinates: ${assets.length}/${topSources.length}`)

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
          execute: async ({ region, startYear, endYear, sector, gas: _gas }) => {
            try {
              // Normalize region name to handle case variations and abbreviations
              const normalizedRegion = region ? normalizeRegion(region) : null
              
              const years = Array.from(
                { length: endYear - startYear + 1 }, 
                (_, i) => startYear + i
              )

              // Get the gadmId for the region using the subdivisions endpoint
              let gadmId: string | undefined = undefined
              if (normalizedRegion) {
                gadmId = await getStateGadmId(normalizedRegion)
              }

              // Fetch sources and filter by region + calculate emissions per year
              const response = await sourcesRanked({
                query: {
                  gadmId,
                  limit: 500,
                  sectors: sector ? [sector] : undefined,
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
              
              if (normalizedRegion && normalizedRegion !== STATE_TO_COUNTRY) {
                filteredAssets = filteredAssets.filter((asset: any) => {
                  const coords = asset.Centroid?.Geometry || asset.geometry?.coordinates || asset.Geometry?.coordinates
                  return coords && isInState(coords, normalizedRegion)
                })
              } else if (region && !normalizedRegion) {
                console.warn(`Region "${region}" could not be recognized`)
              }

              console.log(`Time series: Found ${filteredAssets.length} assets in ${normalizedRegion || region}`)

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

              console.log('Time series result:', {
                region: normalizedRegion || region,
                totalEmissions,
                years,
                timeSeriesData,
                assetsCount: filteredAssets.length
              })

              return {
                region: normalizedRegion || region,
                startYear,
                endYear,
                data: timeSeriesData,
                sector,
                totalDataPoints: filteredAssets.length,
                disclaimer: "Note: Shows current emission totals, not historical year-by-year changes. Historical data not available from API.",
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

