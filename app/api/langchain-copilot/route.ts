import { NextRequest } from "next/server"
import * as ai from "ai"
import { openai } from "@ai-sdk/openai"
import { wrapAISDK } from "langsmith/experimental/vercel"
import { climateTools } from "@/lib/langchain/tools"
import { RunTree } from "langsmith/run_trees"

const { streamText } = wrapAISDK(ai)
const { convertToCoreMessages } = ai

try {
  const sharedClient = RunTree.getSharedClient()
  ;(sharedClient as any).multipartStreamingDisabled = true
} catch (error) {
  console.warn("LangSmith client initialization failed:", error)
}

export const runtime = "edge"
export const maxDuration = 30

const TOOL_NAME_MAP: Record<string, string> = {
  search_top_polluted_places: "searchTopPollutedPlaces",
  get_emissions_data: "getEmissionsData",
  compare_regions: "compareRegions",
  search_assets_by_type: "searchAssetsByType",
  get_climate_time_series: "getClimateTimeSeries",
}

function buildTools(selectedState?: string | null) {
  const toolHandlers: Record<
    string,
    {
      description: string
      inputSchema: any
      execute: (input: Record<string, any>) => Promise<any>
    }
  > = {}

  for (const tool of climateTools) {
    const mappedName = TOOL_NAME_MAP[tool.name] || tool.name

    toolHandlers[mappedName] = {
      description: tool.description,
      inputSchema: tool.schema,
      execute: async (rawInput: Record<string, any>) => {
        const input = { ...rawInput }

        if (!input.region && selectedState) {
          input.region = selectedState
        }

        try {
          const result = await tool._call(input)
          return result
        } catch (error) {
          console.error(`Error executing tool ${mappedName}:`, error)
          return { error: "Failed to execute tool" }
        }
      },
    }
  }

  return toolHandlers
}

function ensureLangSmithTracingDefaults() {
  if (!process.env.LANGSMITH_API_KEY) {
    return
  }

  if (!process.env.LANGSMITH_TRACING) {
    process.env.LANGSMITH_TRACING = "true"
  }

  if (!process.env.LANGSMITH_ENDPOINT) {
    process.env.LANGSMITH_ENDPOINT = "https://api.smith.langchain.com"
  }

  if (!process.env.LANGSMITH_PROJECT) {
    process.env.LANGSMITH_PROJECT = "devdays-climate-copilot"
  }
}

export async function POST(req: NextRequest) {
  try {
    ensureLangSmithTracingDefaults()

    const { messages, selectedState } = await req.json()

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: "Invalid messages format" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      )
    }

    const seenIds = new Set<string>()
    const deduplicatedMessages = messages.filter((msg: any) => {
      const msgId = msg.id || JSON.stringify(msg)
      if (seenIds.has(msgId)) {
        return false
      }
      seenIds.add(msgId)
      return true
    })

    if (deduplicatedMessages.length === 0) {
      return new Response(
        JSON.stringify({ error: "No valid messages found" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      )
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
- Default to top 100 emission sources unless user specifies otherwise

Be concise but informative. Focus on actionable insights.`,
      tools: buildTools(selectedState),
      toolChoice: "auto",
      experimental_telemetry: {
        isEnabled: true,
        functionId: "langchain-copilot",
        metadata: {
          selected_state: selectedState || "None",
          message_count: deduplicatedMessages.length,
        },
      },
    })

    return result.toUIMessageStreamResponse()
  } catch (error) {
    console.error("Error in langchain-copilot API route:", error)
    return new Response(
      JSON.stringify({ error: "Failed to process request" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    )
  }
}
