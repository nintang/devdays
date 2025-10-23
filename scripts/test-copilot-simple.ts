/**
 * Simple Interactive Test for AI Copilot
 * 
 * Run this script to test a single query against the copilot
 */

import 'dotenv/config'

const API_URL = process.env.API_URL || 'http://localhost:3000/api/langchain-copilot'

async function testCopilot(query: string): Promise<void> {
  console.log('🤖 Testing AI Copilot')
  console.log(`Query: "${query}"`)
  console.log('-'.repeat(80))

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [
          {
            role: 'user',
            content: query,
          },
        ],
      }),
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    // Read streaming response
    const reader = response.body?.getReader()
    const decoder = new TextDecoder()

    if (!reader) {
      throw new Error('No response body')
    }

    console.log('📡 Response:')
    let fullResponse = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      const chunk = decoder.decode(value, { stream: true })
      fullResponse += chunk
      process.stdout.write(chunk)
    }

    console.log('\n' + '-'.repeat(80))
    console.log('✅ Test completed')
  } catch (error) {
    console.error('❌ Error:', error)
    process.exit(1)
  }
}

// Get query from command line or use default
const query = process.argv[2] || 'What are the top 5 most polluted places in California?'

testCopilot(query)

