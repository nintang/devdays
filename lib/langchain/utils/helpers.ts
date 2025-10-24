import { adminAreaSearch } from "@/lib/api"

// Cache for US state gadmIds to avoid repeated API calls
const stateGadmIdCache: Map<string, string> = new Map()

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

/**
 * Normalize region name to match US_STATE_BOUNDS keys
 */
export function normalizeRegion(region: string): string | null {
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

/**
 * Check if coordinates are within state bounds
 */
export function isInState(coords: number[], stateName: string): boolean {
  const bounds = US_STATE_BOUNDS[stateName]
  if (!bounds || !coords || coords.length < 2) return false
  
  const [lon, lat] = coords
  return lon >= bounds.west && lon <= bounds.east && 
         lat >= bounds.south && lat <= bounds.north
}

/**
 * Get gadmId for a US state
 */
export async function getStateGadmId(stateName: string): Promise<string | undefined> {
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

