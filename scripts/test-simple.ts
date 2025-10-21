#!/usr/bin/env tsx

/**
 * Simple test script for LangChain tools
 * Tests individual tools directly without complex agent setup
 */

import { SearchTopPollutedPlacesTool, GetEmissionsDataTool } from '../lib/langchain/tools/climate-trace'
import { invokeClimateAgentSimple } from '../lib/langchain/agents/simple-climate-agent'

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
}

function log(message: string, color: keyof typeof colors = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`)
}

async function testTool() {
  log('\n=== Testing SearchTopPollutedPlacesTool ===\n', 'bright')
  
  const tool = new SearchTopPollutedPlacesTool()
  
  log('Tool name: ' + tool.name, 'cyan')
  log('Description: ' + tool.description, 'cyan')
  log('\nRunning tool with input: { region: "Louisiana", limit: 3 }\n', 'yellow')
  
  const startTime = Date.now()
  
  try {
    const result = await tool._call({
      region: 'Louisiana',
      limit: 3,
    })
    
    const duration = Date.now() - startTime
    
    log(`✅ Success! (${duration}ms)`, 'green')
    log('\nResult:', 'cyan')
    console.log(JSON.stringify(result, null, 2))
    
    if (result.locations && result.locations.length > 0) {
      log(`\n📍 Found ${result.locations.length} locations:`, 'green')
      result.locations.forEach((loc: any, i: number) => {
        log(`  ${i + 1}. ${loc.name}`, 'reset')
        log(`     Emissions: ${loc.emissions?.toLocaleString() || 'N/A'} tons CO2e`, 'reset')
        log(`     Sector: ${loc.sector || 'Unknown'}`, 'reset')
      })
    }
    
  } catch (error) {
    const duration = Date.now() - startTime
    log(`❌ Failed! (${duration}ms)`, 'red')
    console.error(error)
  }
}

async function testEmissionsData() {
  log('\n\n=== Testing GetEmissionsDataTool ===\n', 'bright')
  
  const tool = new GetEmissionsDataTool()
  
  log('Tool name: ' + tool.name, 'cyan')
  log('Description: ' + tool.description, 'cyan')
  log('\nRunning tool with input: { region: "Texas", limit: 5 }\n', 'yellow')
  
  const startTime = Date.now()
  
  try {
    const result = await tool._call({
      region: 'Texas',
      limit: 5,
    })
    
    const duration = Date.now() - startTime
    
    log(`✅ Success! (${duration}ms)`, 'green')
    log('\nResult Summary:', 'cyan')
    log(`  Region: ${result.region}`, 'reset')
    log(`  Total Emissions: ${result.totalEmissions?.toLocaleString() || 'N/A'} tons CO2e`, 'reset')
    log(`  Asset Count: ${result.assetCount || 0}`, 'reset')
    log(`  Locations Found: ${result.locations?.length || 0}`, 'reset')
    
    if (result.breakdown && result.breakdown.length > 0) {
      log('\n  Top Sectors:', 'cyan')
      result.breakdown.slice(0, 3).forEach((sector: any) => {
        log(`    - ${sector.Sector}: ${sector.Emissions?.toLocaleString() || 'N/A'} tons`, 'reset')
      })
    }
    
  } catch (error) {
    const duration = Date.now() - startTime
    log(`❌ Failed! (${duration}ms)`, 'red')
    console.error(error)
  }
}

async function testSimpleAgent() {
  log('\n\n=== Testing Simple Climate Agent ===\n', 'bright')
  
  log('Query: "What are the top 3 emission sources in Louisiana?"\n', 'yellow')
  
  const startTime = Date.now()
  
  try {
    const result = await invokeClimateAgentSimple(
      "What are the top 3 emission sources in Louisiana?",
      { selectedState: "Louisiana" }
    )
    
    const duration = Date.now() - startTime
    
    log(`✅ Agent responded! (${duration}ms)`, 'green')
    
    if (result.toolUsed) {
      log(`\n🔧 Tool used: ${result.toolUsed}`, 'cyan')
      log('\n📥 Tool input:', 'cyan')
      console.log(JSON.stringify(result.toolInput, null, 2))
      log('\n📤 Tool output summary:', 'cyan')
      if (result.toolOutput && typeof result.toolOutput === 'object') {
        const output = result.toolOutput as any
        if (output.locations) {
          log(`  Found ${output.locations.length} locations`, 'reset')
        } else if (output.region) {
          log(`  Region: ${output.region}`, 'reset')
        }
      }
    }
    
    log('\n💬 Response:', 'cyan')
    console.log(result.response)
    
  } catch (error) {
    const duration = Date.now() - startTime
    log(`❌ Failed! (${duration}ms)`, 'red')
    console.error(error)
  }
}

async function main() {
  log('\n🧪 LangChain Climate Tools - Simple Test Suite\n', 'bright')
  log('Testing individual tools and simple agent...\n', 'reset')
  
  // Test individual tools
  await testTool()
  await testEmissionsData()
  
  // Test simple agent (if OPENAI_API_KEY is set)
  if (process.env.OPENAI_API_KEY) {
    await testSimpleAgent()
  } else {
    log('\n\n⚠️  Skipping agent test (OPENAI_API_KEY not set)', 'yellow')
  }
  
  log('\n\n✅ All tests complete!\n', 'bright')
}

main().catch((error) => {
  log('\n❌ Fatal error:', 'red')
  console.error(error)
  process.exit(1)
})

