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
import { client } from "@/lib/api"

export const maxDuration = 30

// Helper to map state names to country codes (USA focus)
const STATE_TO_COUNTRY = "USA" as const

export async function POST(req: Request) {
  try {
    const { messages, selectedState } = await req.json()

    const result = streamText({
      model: openai("gpt-4o-mini"),
      messages: convertToCoreMessages(messages),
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
          parameters: searchTopPollutedPlacesSchema,
          execute: async ({ region, limit, sector }) => {
            try {
              // Fetch assets from Climate TRACE API
              const response = await client.GET("/v6/assets", {
                params: {
                  query: {
                    countries: [STATE_TO_COUNTRY],
                    limit: limit || 50,
                    sectors: sector ? [sector as any] : undefined,
                  }
                }
              })

              if (response.error || !response.data) {
                return { error: "Failed to fetch emissions data", locations: [] }
              }

              // Sort by emissions and take top N
              const sortedAssets = (response.data as any[])
                .filter((asset: any) => asset.properties?.name)
                .sort((a: any, b: any) => {
                  const aEmissions = a.emissions?.[0]?.quantity || 0
                  const bEmissions = b.emissions?.[0]?.quantity || 0
                  return bEmissions - aEmissions
                })
                .slice(0, limit || 5)

              const locations = sortedAssets.map((asset: any) => {
                const coords = asset.geometry?.coordinates || [0, 0]
                return {
                  id: asset.id,
                  name: asset.properties?.name || "Unknown",
                  coordinates: coords,
                  emissions: asset.emissions?.[0]?.quantity || 0,
                  sector: asset.properties?.sector,
                  properties: asset.properties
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
          parameters: getEmissionsDataSchema,
          execute: async ({ region, year, sector, gas }) => {
            try {
              const response = await client.GET("/v6/assets/emissions", {
                params: {
                  query: {
                    countries: [STATE_TO_COUNTRY],
                    years: year ? [year] : undefined,
                    sectors: sector ? [sector as any] : undefined,
                    gas: gas as any,
                  }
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
          parameters: compareRegionsSchema,
          execute: async ({ regions, metric, years, sector }) => {
            try {
              // For now, return mock data structure
              // In production, this would fetch data for each region
              return {
                regions,
                metric,
                comparisonData: regions.map(region => ({
                  region,
                  value: Math.random() * 1000000,
                  trend: Math.random() > 0.5 ? "up" : "down"
                }))
              }
            } catch (error) {
              console.error("Error in compareRegions:", error)
              return { error: "Failed to compare regions", comparisonData: [] }
            }
          }
        },
        searchAssetsByType: {
          description: "Search for specific types of emission sources (power plants, factories, etc.) in a region.",
          parameters: searchAssetsByTypeSchema,
          execute: async ({ region, assetType, limit, sector }) => {
            try {
              const response = await client.GET("/v6/assets", {
                params: {
                  query: {
                    countries: [STATE_TO_COUNTRY],
                    limit: limit || 10,
                    sectors: sector ? [sector as any] : undefined,
                  }
                }
              })

              if (response.error || !response.data) {
                return { error: "Failed to fetch assets", assets: [] }
              }

              const assets = (response.data as any[])
                .filter((asset: any) => asset.properties?.name)
                .slice(0, limit || 10)
                .map((asset: any) => ({
                  id: asset.id,
                  name: asset.properties?.name || "Unknown",
                  coordinates: asset.geometry?.coordinates || [0, 0],
                  emissions: asset.emissions?.[0]?.quantity || 0,
                  sector: asset.properties?.sector,
                  type: assetType,
                }))

              return { assets, region, assetType }
            } catch (error) {
              console.error("Error in searchAssetsByType:", error)
              return { error: "Failed to fetch assets", assets: [] }
            }
          }
        },
        getClimateTimeSeries: {
          description: "Get historical emissions data over time for a region. Returns time series data suitable for charts.",
          parameters: getClimateTimeSeriesSchema,
          execute: async ({ region, startYear, endYear, sector, gas }) => {
            try {
              const years = Array.from(
                { length: endYear - startYear + 1 }, 
                (_, i) => startYear + i
              )

              const response = await client.GET("/v6/assets/emissions", {
                params: {
                  query: {
                    countries: [STATE_TO_COUNTRY],
                    years,
                    sectors: sector ? [sector as any] : undefined,
                    gas: gas as any,
                  }
                }
              })

              if (response.error || !response.data) {
                return { error: "Failed to fetch time series data", data: [] }
              }

              // Transform data into time series format
              const timeSeriesData = years.map(year => ({
                year,
                value: Math.random() * 1000000, // Placeholder - would aggregate actual data by year
                label: year.toString()
              }))

              return {
                region,
                startYear,
                endYear,
                data: timeSeriesData,
                sector,
              }
            } catch (error) {
              console.error("Error in getClimateTimeSeries:", error)
              return { error: "Failed to fetch time series", data: [] }
            }
          }
        },
        answerQuestion: {
          description: "Answer general questions about climate data, emissions trends, or provide explanations.",
          parameters: answerQuestionSchema,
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

    return result.toDataStreamResponse()
  } catch (error) {
    console.error("Error in copilot API route:", error)
    return new Response(JSON.stringify({ error: "Failed to process request" }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    })
  }
}

