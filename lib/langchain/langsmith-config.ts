/**
 * LangSmith Configuration
 * Sets up tracing for LangChain agents and tools
 */

export function initializeLangSmith() {
  // Set up environment variables for LangSmith
  // These should be in your .env.local file:
  // LANGSMITH_API_KEY=your_api_key
  // LANGSMITH_PROJECT=your_project_name (optional, defaults to "default")
  
  if (!process.env.LANGSMITH_API_KEY) {
    console.warn(
      "⚠️  LangSmith API key not found. Set LANGSMITH_API_KEY in your environment to enable tracing."
    )
    return
  }

  // LangSmith is automatically enabled when LANGSMITH_API_KEY is set
  // and LANGCHAIN_TRACING_V2=true
  process.env.LANGCHAIN_TRACING_V2 = "true"
  
  console.log("✅ LangSmith tracing enabled")
}

/**
 * Get LangSmith run metadata
 */
export function getLangSmithMetadata(userInput: string) {
  return {
    project_name: process.env.LANGSMITH_PROJECT || "default",
    tags: ["climate-agent", "emissions-data"],
    metadata: {
      user_input: userInput,
      timestamp: new Date().toISOString(),
    },
  }
}
