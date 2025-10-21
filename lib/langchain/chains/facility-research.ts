import { ChatOpenAI } from "@langchain/openai"
import { z } from "zod"

/**
 * Input schema for facility research
 */
export const facilityResearchSchema = z.object({
  facilityName: z.string().describe("Name of the facility to research"),
  sector: z.string().optional().describe("Sector/industry of the facility"),
  coordinates: z.array(z.number()).optional().describe("Geographic coordinates [lon, lat]"),
  emissions: z.number().optional().describe("Emissions quantity in tons CO2e"),
})

export type FacilityResearchInput = z.infer<typeof facilityResearchSchema>

/**
 * Output schema for facility research
 */
export interface FacilityResearchOutput {
  summary: string
  keyFacts: string[]
  sources?: string[]
  recommendations?: string[]
}

/**
 * Create a facility research prompt
 */
function createFacilityResearchPrompt(input: FacilityResearchInput): string {
  const coordsStr = input.coordinates 
    ? `[${input.coordinates[0].toFixed(4)}, ${input.coordinates[1].toFixed(4)}]`
    : "Not available"
  
  const emissionsStr = input.emissions?.toLocaleString() || "Not available"
  
  return `You are a climate research assistant specializing in emissions facilities analysis.

Facility Information:
- Name: ${input.facilityName}
- Sector: ${input.sector || "Unknown"}
- Coordinates: ${coordsStr}
- Annual Emissions: ${emissionsStr} tons CO2e

Your task is to provide a comprehensive summary of this facility, including:
1. What type of facility it is and what it does
2. Its environmental impact and emissions profile
3. Context about the sector it operates in
4. Potential mitigation strategies or technologies that could reduce emissions
5. Relevant regulations or standards that apply

Provide your response in the following JSON format:
{
  "summary": "A 2-3 paragraph overview of the facility",
  "keyFacts": ["Fact 1", "Fact 2", "Fact 3", "Fact 4"],
  "sources": ["Source 1", "Source 2"],
  "recommendations": ["Recommendation 1", "Recommendation 2"]
}

Be factual and cite general industry knowledge. If specific information about this exact facility is not available, provide general information about similar facilities in this sector.`
}

/**
 * Research a facility and return structured results
 */
export async function researchFacility(
  input: FacilityResearchInput,
  config?: {
    temperature?: number
    modelName?: string
  }
): Promise<FacilityResearchOutput> {
  try {
    const {
      temperature = 0.3,
      modelName = "gpt-4o-mini"
    } = config || {}

    // Initialize the LLM
    const llm = new ChatOpenAI({
      modelName,
      temperature,
    })
    
    // Create the prompt
    const prompt = createFacilityResearchPrompt(input)
    
    // Invoke the LLM
    const result = await llm.invoke(prompt)

    // Parse the JSON response
    try {
      const parsed = JSON.parse(result.content as string)
      return {
        summary: parsed.summary || "No summary available",
        keyFacts: parsed.keyFacts || [],
        sources: parsed.sources || [],
        recommendations: parsed.recommendations || [],
      }
    } catch {
      // If JSON parsing fails, return the raw text as summary
      return {
        summary: result.content as string,
        keyFacts: [],
        sources: [],
        recommendations: [],
      }
    }
  } catch (error) {
    console.error("Error in researchFacility:", error)
    return {
      summary: "Failed to research facility. Please try again.",
      keyFacts: [],
      sources: [],
      recommendations: [],
    }
  }
}

