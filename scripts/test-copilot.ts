/**
 * Test script for the AI Copilot
 * 
 * This script sends various test queries to the langchain-copilot API endpoint
 * to verify that all tools are working correctly.
 */

import 'dotenv/config'

const API_URL = 'http://localhost:3000/api/langchain-copilot'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

interface TestCase {
  name: string
  query: string
  expectedTool?: string
  description: string
}

const testCases: TestCase[] = [
  {
    name: 'Test 1: Search Top Polluted Places',
    query: 'What are the top 5 most polluted places in California?',
    expectedTool: 'search_top_polluted_places',
    description: 'Should find and list the top 5 polluted locations in California',
  },
  {
    name: 'Test 2: Get Emissions Data',
    query: 'Get emissions data for Texas',
    expectedTool: 'get_emissions_data',
    description: 'Should return total emissions, asset count, and sector breakdown for Texas',
  },
  {
    name: 'Test 3: Compare Regions',
    query: 'Compare emissions between California, Texas, and New York',
    expectedTool: 'compare_regions',
    description: 'Should compare emissions data across three states',
  },
  {
    name: 'Test 4: Search Assets by Type',
    query: 'Find power plants in Louisiana',
    expectedTool: 'search_assets_by_type',
    description: 'Should find electricity generation facilities in Louisiana',
  },
  {
    name: 'Test 5: Climate Time Series',
    query: 'Show me emissions trends for Florida from 2018 to 2023',
    expectedTool: 'get_climate_time_series',
    description: 'Should return time series data for Florida',
  },
  {
    name: 'Test 6: Sector-Specific Query',
    query: 'What are the top oil and gas facilities in Texas by emissions?',
    expectedTool: 'search_assets_by_type',
    description: 'Should find oil and gas facilities in Texas sorted by emissions',
  },
  {
    name: 'Test 7: Multi-State Search',
    query: 'Show me the worst polluters in the Gulf Coast states',
    expectedTool: 'search_top_polluted_places',
    description: 'Should identify top polluters in states along the Gulf Coast',
  },
  {
    name: 'Test 8: Detailed Emissions Analysis',
    query: 'Give me a detailed breakdown of emissions in Pennsylvania by sector',
    expectedTool: 'get_emissions_data',
    description: 'Should provide sector breakdown for Pennsylvania',
  },
  {
    name: 'Test 9: Simple Question',
    query: 'What is the Climate TRACE API?',
    expectedTool: undefined,
    description: 'Should answer without calling tools - just using knowledge',
  },
  {
    name: 'Test 10: Refineries Search',
    query: 'List refineries in Louisiana',
    expectedTool: 'search_assets_by_type',
    description: 'Should find refineries specifically',
  },
]

async function testQuery(testCase: TestCase): Promise<void> {
  console.log(`\n${'='.repeat(80)}`)
  console.log(`${testCase.name}`)
  console.log(`${'='.repeat(80)}`)
  console.log(`Query: "${testCase.query}"`)
  console.log(`Description: ${testCase.description}`)
  console.log(`Expected Tool: ${testCase.expectedTool || 'None (direct answer)'}`)
  console.log(`${'-'.repeat(80)}`)

  const messages: Message[] = [
    {
      role: 'user',
      content: testCase.query,
    },
  ]

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ messages }),
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    console.log('Response Status:', response.status)
    console.log('Response Headers:', Object.fromEntries(response.headers.entries()))

    // Read the streaming response
    const reader = response.body?.getReader()
    const decoder = new TextDecoder()
    let fullResponse = ''

    if (!reader) {
      throw new Error('No reader available')
    }

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      const chunk = decoder.decode(value, { stream: true })
      fullResponse += chunk
      // Show progress
      process.stdout.write('.')
    }

    console.log('\n\nFull Response:')
    console.log(fullResponse)
    
    // Parse response to check for tool calls
    if (fullResponse.includes('tool') || fullResponse.includes('function')) {
      console.log('\n✅ Tool call detected in response')
    } else {
      console.log('\n📝 Direct answer (no tool calls)')
    }

    console.log(`\n✅ Test completed successfully`)
  } catch (error) {
    console.error(`\n❌ Test failed:`, error)
  }
}

async function runAllTests(): Promise<void> {
  console.log('🚀 Starting AI Copilot Tests')
  console.log(`Testing endpoint: ${API_URL}`)
  console.log(`Total test cases: ${testCases.length}\n`)

  for (let i = 0; i < testCases.length; i++) {
    await testQuery(testCases[i])
    
    // Wait between tests to avoid rate limiting
    if (i < testCases.length - 1) {
      console.log('\n⏳ Waiting 2 seconds before next test...')
      await new Promise(resolve => setTimeout(resolve, 2000))
    }
  }

  console.log('\n' + '='.repeat(80))
  console.log('🎉 All tests completed!')
  console.log('='.repeat(80))
}

// Run tests if this script is executed directly
if (require.main === module) {
  runAllTests().catch(console.error)
}

export { testQuery, runAllTests, testCases }

