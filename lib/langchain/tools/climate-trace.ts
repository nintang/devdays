import { StructuredTool } from "@langchain/core/tools"
import { z } from "zod"
import { 
  searchTopPollutedPlacesSchema,
  getEmissionsDataSchema,
  compareRegionsSchema,
  searchAssetsByTypeSchema,
  getClimateTimeSeriesSchema,
} from "@/lib/utils/climate-functions"
import { sourcesRanked } from "@/lib/api"
import { normalizeRegion, isInState, getStateGadmId } from "../utils/helpers"

/**
 * Tool for searching top polluted places in a region
 */
export class SearchTopPollutedPlacesTool extends StructuredTool {
  name = "search_top_polluted_places"
  description = "Find the most polluted locations in a region based on emissions data. Returns a list of places with coordinates for map visualization."
  schema = searchTopPollutedPlacesSchema

  async _call(input: z.infer<typeof searchTopPollutedPlacesSchema>) {
    try {
      const { region, limit, sector } = input
      
      // Normalize region name to handle case variations and abbreviations
      const normalizedRegion = region ? normalizeRegion(region) : null
      
      // Get the gadmId for the region
      let gadmId: string | undefined = undefined
      if (normalizedRegion) {
        gadmId = await getStateGadmId(normalizedRegion)
      }
      
      // Fetch sources using the gadmId for geographic filtering
      const response = await sourcesRanked({
        query: {
          gadmId,
          limit: limit ? limit * 10 : 500,
          sectors: sector ? [sector] : undefined,
        }
      })

      if (response.error || !response.data) {
        return { error: "Failed to fetch emissions data", locations: [] }
      }

      const sources = response.data
      if (!Array.isArray(sources)) {
        return { error: "Invalid data structure", locations: [] }
      }

      // Filter and sort sources
      const filteredSources = sources.filter(source => source.name)
      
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
            const response = await fetch(
              `https://api.climatetrace.org/v7/sources/${source.id}`
            )
            
            if (response.ok) {
              const detailsData = await response.json()
              
              if (detailsData?.centroid) {
                const centroid = detailsData.centroid
                return {
                  id: source.id!,
                  name: source.name || "Unknown",
                  coordinates: [centroid.longitude || 0, centroid.latitude || 0],
                  emissions: source.emissionsQuantity || 0,
                  sector: source.sector || "unknown",
                  properties: source
                }
              }
            }
          } catch (err) {
            console.error(`Failed to fetch details for source ${source.id}:`, err)
          }
          
          return {
            id: source.id!,
            name: source.name || "Unknown",
            coordinates: [0, 0],
            emissions: source.emissionsQuantity || 0,
            sector: source.sector || "unknown",
            properties: source
          }
        })
      )
      
      // Filter by state boundaries if we have coordinates
      const locations = normalizedRegion
        ? locationsWithDetails.filter(loc => {
            const [lon, lat] = loc.coordinates
            return isInState([lon, lat], normalizedRegion)
          })
        : locationsWithDetails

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
}

/**
 * Tool for getting emissions data and statistics
 */
export class GetEmissionsDataTool extends StructuredTool {
  name = "get_emissions_data"
  description = "Get emissions statistics and metrics for a specific region. Returns key statistics like total emissions, sector breakdown, and locations for map visualization."
  schema = getEmissionsDataSchema

  async _call(input: z.infer<typeof getEmissionsDataSchema>) {
    try {
      const { region, limit = 100, year, sector } = input
      
      const normalizedRegion = region ? normalizeRegion(region) : null
      
      let gadmId: string | undefined = undefined
      if (normalizedRegion) {
        gadmId = await getStateGadmId(normalizedRegion)
      }
      
      const response = await sourcesRanked({
        query: {
          gadmId,
          limit: 500,
          year: year || undefined,
          sectors: sector ? [sector] : undefined,
        }
      })

      if (response.error || !response.data) {
        return { error: "Failed to fetch emissions data", metrics: [] }
      }

      const sources = response.data
      if (!Array.isArray(sources)) {
        return { error: "Invalid data structure", metrics: [] }
      }

      const filteredSources = sources.filter(source => source.name)
      const requestedLimit = Math.max(1, limit ?? 100)

      const sortedSources = [...filteredSources].sort(
        (a, b) => (b.emissionsQuantity || 0) - (a.emissionsQuantity || 0)
      )
      const topSources = sortedSources.slice(0, requestedLimit)

      const totalEmissions = topSources.reduce((sum, source) => {
        return sum + (source.emissionsQuantity || 0)
      }, 0)

      // Group by sector for breakdown
      const sectorBreakdown = new Map<string, number>()
      topSources.forEach((source) => {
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

      // Fetch coordinates for top N sources
      const locations = await Promise.all(
        topSources.map(async (source) => {
          try {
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
              return {
                id: source.id,
                name: source.name || "Unknown",
                coordinates: [centroid.longitude || 0, centroid.latitude || 0],
                emissions: source.emissionsQuantity || 0,
                sector: source.sector || "unknown",
                properties: source
              }
            }
          } catch (err) {
            console.error(`Failed to fetch details for source ${source.id}:`, err)
          }
          return null
        })
      ).then((locs) => locs.filter((loc): loc is NonNullable<typeof loc> => loc !== null))

      return {
        region: normalizedRegion || region,
        totalEmissions,
        assetCount: locations.length,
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
}

/**
 * Tool for comparing emissions across multiple regions
 */
export class CompareRegionsTool extends StructuredTool {
  name = "compare_regions"
  description = "Compare climate and emissions data between multiple regions. Returns comparison data suitable for charts."
  schema = compareRegionsSchema

  async _call(input: z.infer<typeof compareRegionsSchema>) {
    try {
      const { regions, metric, sector } = input
      
      const comparisonData = await Promise.all(
        regions.map(async (region: string) => {
          const normalizedRegion = normalizeRegion(region)
          
          let gadmId: string | undefined = undefined
          if (normalizedRegion) {
            gadmId = await getStateGadmId(normalizedRegion)
          }
          
          const regionResponse = await sourcesRanked({
            query: {
              gadmId,
              limit: 500,
              sectors: sector ? [sector] : undefined,
            }
          })
          
          const regionSources = regionResponse.data || []
          
          const totalEmissions = regionSources.reduce((sum, source) => {
            return sum + (source.emissionsQuantity || 0)
          }, 0)

          console.log(`${normalizedRegion || region}: ${regionSources.length} sources, ${totalEmissions} total emissions`)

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
}

/**
 * Tool for searching specific types of assets
 */
export class SearchAssetsByTypeTool extends StructuredTool {
  name = "search_assets_by_type"
  description = "Search for specific types of emission sources (power plants, factories, etc.) in a region."
  schema = searchAssetsByTypeSchema

  async _call(input: z.infer<typeof searchAssetsByTypeSchema>) {
    try {
      const { region, assetType, limit, sector } = input
      
      const normalizedRegion = region ? normalizeRegion(region) : null
      
      let gadmId: string | undefined = undefined
      if (normalizedRegion) {
        gadmId = await getStateGadmId(normalizedRegion)
      }
      
      const response = await sourcesRanked({
        query: {
          gadmId,
          limit: 500,
          sectors: sector ? [sector] : undefined,
        }
      })

      if (response.error || !response.data) {
        return { error: "Failed to fetch sources", assets: [] }
      }

      const sources = response.data
      if (!Array.isArray(sources)) {
        return { error: "Invalid data structure", assets: [] }
      }

      let filteredSources = sources.filter(source => source.name)

      // Filter by asset type
      if (assetType) {
        const assetTypeLower = assetType.toLowerCase()
        filteredSources = filteredSources.filter((source) => {
          const sector = (source.sector || '').toLowerCase()
          const sourceType = (source.sourceType || '').toLowerCase()
          const assetTypeField = (source.assetType || '').toLowerCase()
          const name = (source.name || '').toLowerCase()
          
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
          
          return sector.includes(assetTypeLower) || 
                 sourceType.includes(assetTypeLower) || 
                 assetTypeField.includes(assetTypeLower) || 
                 name.includes(assetTypeLower)
        })
      }
      
      const requestedCount = limit || 10
      const candidateSources = filteredSources
        .sort((a, b) => (b.emissionsQuantity || 0) - (a.emissionsQuantity || 0))
        .slice(0, Math.min(filteredSources.length, requestedCount * 5))

      const assets: Array<{
        id: number | string
        name: string
        coordinates: [number, number]
        emissions: number
        sector?: string
        type?: string
        properties?: Record<string, any>
      }> = []

      for (const source of candidateSources) {
        if (source.id === undefined || source.id === null) {
          continue
        }

        const sourceId =
          typeof source.id === "string" ? source.id : String(source.id)

        if (!sourceId) {
          continue
        }

        let coordinates: [number, number] | null = null

        try {
          const detailsResponse = await fetch(
            `https://api.climatetrace.org/v7/sources/${encodeURIComponent(sourceId)}`
          )

          if (detailsResponse.ok) {
            const detailsData = await detailsResponse.json()
            const centroid = detailsData?.centroid
            if (
              centroid &&
              typeof centroid.longitude === "number" &&
              typeof centroid.latitude === "number"
            ) {
              coordinates = [centroid.longitude, centroid.latitude]
            }
          }
        } catch (err) {
          console.error(`Failed to fetch details for source ${source.id}:`, err)
        }

        if (!coordinates) {
          continue
        }

        assets.push({
          id: source.id,
          name: source.name || "Unknown",
          coordinates,
          emissions: source.emissionsQuantity || 0,
          sector: source.sector,
          type: assetType,
          properties: source as Record<string, any>,
        })

        if (assets.length >= requestedCount) {
          break
        }
      }

      return {
        assets,
        region: normalizedRegion || region,
        assetType,
      }
    } catch (error) {
      console.error("Error in searchAssetsByType:", error)
      return { error: "Failed to fetch assets", assets: [] }
    }
  }
}

/**
 * Tool for getting climate time series data
 */
export class GetClimateTimeSeriesDataTool extends StructuredTool {
  name = "get_climate_time_series"
  description = "Get historical emissions data over time for a region. Returns time series data suitable for charts. Note: Current API limitation shows current totals, not year-by-year historical changes."
  schema = getClimateTimeSeriesSchema

  async _call(input: z.infer<typeof getClimateTimeSeriesSchema>) {
    try {
      const { region, startYear, endYear, sector } = input
      
      const normalizedRegion = region ? normalizeRegion(region) : null
      
      const years = Array.from(
        { length: endYear - startYear + 1 }, 
        (_, i) => startYear + i
      )

      let gadmId: string | undefined = undefined
      if (normalizedRegion) {
        gadmId = await getStateGadmId(normalizedRegion)
      }

      const seriesResults: Array<{ year: number; value: number; assetCount: number }> = []

      for (const year of years) {
        try {
          const yearlyResponse = await sourcesRanked({
            query: {
              gadmId,
              limit: 500,
              sectors: sector ? [sector] : undefined,
              year,
            }
          })

          if (yearlyResponse.error || !Array.isArray(yearlyResponse.data)) {
            console.warn(`Time series: No data for ${normalizedRegion || region} in ${year}`)
            seriesResults.push({ year, value: 0, assetCount: 0 })
            continue
          }

          const assetsForYear = yearlyResponse.data.filter((asset: any) => asset.name)
          const totalForYear = assetsForYear.reduce((sum: number, asset: any) => {
            const emissions = asset.emissionsQuantity || 0
            return sum + emissions
          }, 0)

          seriesResults.push({
            year,
            value: totalForYear,
            assetCount: assetsForYear.length,
          })
        } catch (yearError) {
          console.error(`Time series: Failed to fetch ${year} data for ${normalizedRegion || region}`, yearError)
          seriesResults.push({ year, value: 0, assetCount: 0 })
        }
      }

      const filteredSeries = seriesResults.filter(point => point.value > 0)

      if (filteredSeries.length === 0) {
        return {
          region: normalizedRegion || region,
          startYear,
          endYear,
          data: [],
          sector,
          totalDataPoints: 0,
          disclaimer: "No historical data found for the selected range. Climate TRACE v7 provides annual values starting in 2021.",
        }
      }

      const timeSeriesData = filteredSeries.map(point => ({
        year: point.year,
        value: point.value,
        label: point.year.toString(),
      }))

      const earliestYear = Math.min(...filteredSeries.map(point => point.year))

      return {
        region: normalizedRegion || region,
        startYear,
        endYear,
        data: timeSeriesData,
        sector,
        totalDataPoints: filteredSeries.reduce((sum, point) => sum + point.assetCount, 0),
        disclaimer: earliestYear > startYear
          ? `Annual data is available from ${earliestYear} onward. Showing totals through ${endYear}.`
          : "Annual totals reflect Climate TRACE v7 data and may be unavailable for earlier years.",
      }
    } catch (error) {
      console.error("Error in getClimateTimeSeries:", error)
      return { error: "Failed to fetch time series", data: [] }
    }
  }
}
