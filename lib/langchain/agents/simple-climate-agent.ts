import { ChatOpenAI } from "@langchain/openai"
import { climateTools } from "../tools"
import { initializeLangSmith } from "../langsmith-config"

/**
 * Simple Climate Agent using tool binding
 * This is a simplified version for testing without complex agent frameworks
 */
export async function invokeClimateAgentSimple(
  input: string,
  config?: {
    selectedState?: string
    temperature?: number
    modelName?: string
  }
) {
  const {
    selectedState = null,
    temperature = 0.7,
    modelName = "gpt-4o-mini"
  } = config || {}

  // Initialize LangSmith tracing
  initializeLangSmith()

  // Initialize the LLM
  const llm = new ChatOpenAI({
    modelName,
    temperature,
  })

  // Bind tools to the model
  const llmWithTools = llm.bindTools(climateTools)

  // Create system message
  const systemMessage = `You are a climate data assistant helping users explore emissions and environmental data.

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

Be concise but informative. Focus on actionable insights.`

  // Invoke the model
  const messages = [
    { role: "system" as const, content: systemMessage },
    { role: "user" as const, content: input }
  ]

  const result = await llmWithTools.invoke(messages)

  // Check if model wants to use tools
  if (result.tool_calls && result.tool_calls.length > 0) {
    const toolCall = result.tool_calls[0]
    const tool = climateTools.find(t => t.name === toolCall.name)
    
    if (tool) {
      console.log(`🔧 Executing tool: ${toolCall.name}`)
      console.log(`📥 Input:`, JSON.stringify(toolCall.args, null, 2))
      
      const toolResult = await tool._call(toolCall.args as any)
      
      console.log(`📤 Output:`, JSON.stringify(toolResult, null, 2))
      
      return {
        toolUsed: toolCall.name,
        toolInput: toolCall.args,
        toolOutput: toolResult,
        response: result.content,
      }
    }
  }

  return {
    toolUsed: null,
    toolInput: null,
    toolOutput: null,
    response: result.content,
  }
}

