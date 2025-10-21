import { NextRequest } from "next/server"
import { invokeClimateAgentSimple } from "@/lib/langchain/agents/simple-climate-agent"

export const maxDuration = 30

export async function POST(req: NextRequest) {
  try {
    const { messages, selectedState } = await req.json()

    // Validate messages
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: "Invalid messages format" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      })
    }

    // Get the last user message
    const lastMessage = messages[messages.length - 1]
    const userInput = lastMessage.content || lastMessage.text || ""

    if (!userInput) {
      return new Response(JSON.stringify({ error: "No user input provided" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      })
    }

    // Use the simple climate agent
    const result = await invokeClimateAgentSimple(userInput, {
      selectedState: selectedState || null,
      temperature: 0.7,
      modelName: "gpt-4o-mini"
    })

    // Format the response
    let content = ""
    
    if (result.toolUsed && result.toolOutput) {
      // Tool was executed, format the results
      const toolData = result.toolOutput as any
      
      if ('locations' in toolData && toolData.locations) {
        content = `## Found ${toolData.total || toolData.locations.length} Locations\n\n`
        toolData.locations.slice(0, 10).forEach((loc: any, i: number) => {
          content += `**${i + 1}. ${loc.name}**\n`
          content += `- Emissions: ${loc.emissions?.toLocaleString() || 'N/A'} tons CO2e\n`
          content += `- Sector: ${loc.sector || 'Unknown'}\n\n`
        })
      } else if ('region' in toolData && toolData.region) {
        content = `## Emissions Data: ${toolData.region}\n\n`
        if ('totalEmissions' in toolData) {
          content += `📊 **Total Emissions:** ${toolData.totalEmissions?.toLocaleString() || 'N/A'} tons CO2e\n`
        }
        if ('assetCount' in toolData) {
          content += `🏭 **Total Sources:** ${toolData.assetCount || 0}\n\n`
        }
        
        if ('breakdown' in toolData && toolData.breakdown) {
          content += `### Top Sectors:\n\n`
          toolData.breakdown.slice(0, 5).forEach((sector: any) => {
            content += `- **${sector.Sector}:** ${sector.Emissions?.toLocaleString() || 'N/A'} tons CO2e\n`
          })
        }
      } else if ('comparisonData' in toolData && toolData.comparisonData) {
        content = `## Regional Comparison\n\n`
        toolData.comparisonData.forEach((region: any) => {
          content += `**${region.region}:** ${region.value?.toLocaleString() || 'N/A'} tons CO2e\n`
        })
      } else {
        content = JSON.stringify(toolData, null, 2)
      }
    } else {
      // No tool used, return the text response
      content = result.response as string || "No response generated"
    }

    // Stream the response
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const response = {
            id: crypto.randomUUID(),
            role: "assistant",
            content: content,
            createdAt: new Date(),
            toolUsed: result.toolUsed || undefined,
          }

          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(response)}\n\n`)
          )
          controller.enqueue(encoder.encode(`data: [DONE]\n\n`))
          controller.close()
        } catch (error) {
          console.error("Error formatting response:", error)
          
          const errorResponse = {
            id: crypto.randomUUID(),
            role: "assistant",
            content: "I apologize, but I encountered an error processing your request. Please try again.",
            createdAt: new Date(),
            error: true,
          }
          
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(errorResponse)}\n\n`)
          )
          controller.enqueue(encoder.encode(`data: [DONE]\n\n`))
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
      },
    })
  } catch (error) {
    console.error("Error in langchain-copilot API route:", error)
    return new Response(JSON.stringify({ error: "Failed to process request" }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    })
  }
}

