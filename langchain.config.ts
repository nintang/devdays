/**
 * LangChain Configuration
 * 
 * Centralized configuration for LangChain components
 */

export const langchainConfig = {
  /**
   * Default model settings
   */
  models: {
    default: "gpt-4o-mini",
    advanced: "gpt-4o",
    temperature: 0.7,
    temperatureFacility: 0.3, // Lower temperature for factual facility research
  },

  /**
   * Tool timeout configurations (in milliseconds)
   */
  timeouts: {
    toolExecution: 30000, // 30 seconds
    apiCall: 15000, // 15 seconds
  },

  /**
   * Memory settings
   */
  memory: {
    maxTokens: 2000,
    returnMessages: true,
  },

  /**
   * Agent settings
   */
  agent: {
    maxIterations: 5,
    verbose: process.env.NODE_ENV === "development",
  },

  /**
   * LangSmith tracing settings
   */
  tracing: {
    enabled: process.env.LANGCHAIN_TRACING_V2 === "true",
    project: process.env.LANGCHAIN_PROJECT || "devdays-climate-copilot",
  },

  /**
   * Feature flags
   */
  features: {
    useLangChainCopilot: process.env.NEXT_PUBLIC_USE_LANGCHAIN === "true",
    useLangChainFacilityResearch: process.env.USE_LANGCHAIN_FACILITY_RESEARCH === "true",
  },
}

export default langchainConfig

