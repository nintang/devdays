import { ChatOpenAI } from "@langchain/openai"
import { createToolCallingAgent, AgentExecutor } from "langchain/agents"
import { ChatPromptTemplate, MessagesPlaceholder } from "@langchain/core/prompts"
import { climateTools } from "../tools"

/**
 * Create a Climate Research Agent with tools
 */
export async function createClimateAgent(config?: {
  selectedState?: string
  temperature?: number
  modelName?: string
}) {
  const {
    selectedState = null,
    temperature = 0.7,
    modelName = "gpt-4o-mini"
  } = config || {}

  // Initialize the LLM
  const llm = new ChatOpenAI({
    modelName,
    temperature,
    streaming: true,
  })

  // Create the system prompt
  const systemPrompt = `You are a climate data assistant helping users explore emissions and environmental data.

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

Be concise but informative. Focus on actionable insights.`

  // Create the prompt template
  const prompt = ChatPromptTemplate.fromMessages([
    ["system", systemPrompt],
    ["human", "{input}"],
    new MessagesPlaceholder("agent_scratchpad"),
  ])

  // Create the agent
  const agent = await createToolCallingAgent({
    llm,
    tools: climateTools,
    prompt,
  })

  // Create the agent executor
  const agentExecutor = new AgentExecutor({
    agent,
    tools: climateTools,
    verbose: process.env.NODE_ENV === "development",
    maxIterations: 5,
  })

  return agentExecutor
}

/**
 * Simple interface for invoking the climate agent
 */
export async function invokeClimateAgent(
  input: string,
  config?: {
    selectedState?: string
    temperature?: number
    modelName?: string
  }
) {
  const agent = await createClimateAgent(config)
  const result = await agent.invoke({ input })
  return result
}

