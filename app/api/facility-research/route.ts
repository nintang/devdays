import { NextRequest, NextResponse } from 'next/server'
import { tavily } from '@tavily/core'
import { openai } from '@ai-sdk/openai'
import { generateText } from 'ai'
import { researchFacility } from '@/lib/langchain/chains/facility-research'

// Initialize Tavily client
const tavilyClient = tavily({
  apiKey: process.env.TAVILY_API_KEY!,
})

// Check if we should use LangChain
const USE_LANGCHAIN = process.env.USE_LANGCHAIN_FACILITY_RESEARCH === 'true'

export async function POST(request: NextRequest) {
  try {
    const { facilityName, sector, coordinates, emissions } = await request.json()

    if (!facilityName) {
      return NextResponse.json(
        { error: 'Facility name is required' },
        { status: 400 }
      )
    }

    console.log(`[Facility Research] Researching: ${facilityName}`)

    // Use LangChain if enabled
    if (USE_LANGCHAIN) {
      console.log(`[Facility Research] Using LangChain chain`)
      const result = await researchFacility({
        facilityName,
        sector,
        coordinates,
        emissions,
      })

      return NextResponse.json({
        summary: result.summary,
        keyFacts: result.keyFacts,
        sources: result.sources?.map(source => ({
          title: source,
          url: '#',
          snippet: source,
        })) || [],
      })
    }

    // Otherwise, use Tavily + Vercel AI SDK (existing implementation)
    // Construct search query
    const searchQuery = `${facilityName} ${sector || ''} facility emissions greenhouse gas operations environmental impact`

    // Search with Tavily
    const searchResponse = await tavilyClient.search(searchQuery, {
      maxResults: 5,
      searchDepth: 'advanced',
      includeAnswer: false,
    })

    console.log(`[Facility Research] Found ${searchResponse.results.length} sources`)

    // Prepare context for AI
    const context = searchResponse.results
      .map((result, idx) => `
Source ${idx + 1}: ${result.title}
URL: ${result.url}
Content: ${result.content}
      `)
      .join('\n\n')

    // Generate summary with AI
    const prompt = `You are an environmental analyst. Based on the following real-world information about "${facilityName}", provide a comprehensive summary of the facility's operations, environmental impact, and key facts.

Facility Details:
- Name: ${facilityName}
- Sector: ${sector || 'Unknown'}
- Emissions: ${emissions ? `${emissions.toLocaleString()} tons CO2e` : 'Unknown'}
- Location: ${coordinates ? `${coordinates[1].toFixed(4)}°N, ${coordinates[0].toFixed(4)}°W` : 'Unknown'}

Web Search Results:
${context}

Provide:
1. A comprehensive 2-3 paragraph summary of the facility's operations and environmental impact
2. 3-5 key facts as bullet points

Format your response as JSON:
{
  "summary": "Your comprehensive summary here...",
  "keyFacts": ["Fact 1", "Fact 2", "Fact 3"]
}

Be factual and cite specific information from the sources. If information is limited, acknowledge it.`

    const { text } = await generateText({
      model: openai('gpt-4o'),
      prompt,
      temperature: 0.7,
    })

    // Parse AI response
    let summary = ''
    let keyFacts: string[] = []

    try {
      // Try to parse as JSON first
      const parsed = JSON.parse(text)
      summary = parsed.summary || text
      keyFacts = parsed.keyFacts || []
    } catch {
      // If parsing fails, use the raw text as summary
      summary = text
      
      // Try to extract key facts from text
      const bulletPoints = text.match(/[-•*]\s+(.+)/g)
      if (bulletPoints) {
        keyFacts = bulletPoints.map(point => point.replace(/^[-•*]\s+/, '').trim())
      }
    }

    // Prepare sources
    const sources = searchResponse.results.slice(0, 3).map(result => ({
      title: result.title,
      url: result.url,
      snippet: result.content.substring(0, 150) + '...',
    }))

    console.log(`[Facility Research] Generated summary for ${facilityName}`)

    return NextResponse.json({
      summary,
      keyFacts,
      sources,
    })
  } catch (error) {
    console.error('[Facility Research] Error:', error)
    return NextResponse.json(
      { error: 'Failed to research facility' },
      { status: 500 }
    )
  }
}

