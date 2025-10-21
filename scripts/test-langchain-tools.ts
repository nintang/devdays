#!/usr/bin/env tsx

/**
 * Interactive CLI script to test LangChain Climate TRACE tools
 * 
 * Usage:
 *   npx tsx scripts/test-langchain-tools.ts
 * 
 * This script allows you to:
 * - Test individual tools with custom parameters
 * - See formatted results
 * - Save test results to .langchain-tests/ directory
 */

import * as fs from 'fs'
import * as path from 'path'
import { climateTools } from '../lib/langchain/tools'

// ANSI color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
}

function log(message: string, color: keyof typeof colors = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`)
}

function printHeader(title: string) {
  console.log('\n' + '='.repeat(60))
  log(title, 'bright')
  console.log('='.repeat(60) + '\n')
}

function printToolInfo(tool: any, index: number) {
  log(`${index}. ${tool.name}`, 'cyan')
  log(`   ${tool.description}`, 'reset')
  console.log()
}

async function saveTestResult(toolName: string, input: any, output: any) {
  const testDir = path.join(process.cwd(), '.langchain-tests')
  
  // Create directory if it doesn't exist
  if (!fs.existsSync(testDir)) {
    fs.mkdirSync(testDir, { recursive: true })
  }
  
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
  const filename = `${toolName}_${timestamp}.json`
  const filepath = path.join(testDir, filename)
  
  const testResult = {
    toolName,
    timestamp: new Date().toISOString(),
    input,
    output,
  }
  
  fs.writeFileSync(filepath, JSON.stringify(testResult, null, 2))
  log(`✅ Test result saved to: ${filename}`, 'green')
}

function formatJSON(obj: any, indent: number = 2): string {
  return JSON.stringify(obj, null, indent)
}

// Example test cases for each tool
const exampleTests = {
  search_top_polluted_places: {
    region: 'Louisiana',
    limit: 5,
    sector: 'oil-and-gas',
  },
  get_emissions_data: {
    region: 'Texas',
    limit: 10,
    year: 2024,
  },
  compare_regions: {
    regions: ['Louisiana', 'Texas', 'California'],
    metric: 'total_emissions',
  },
  search_assets_by_type: {
    region: 'Louisiana',
    assetType: 'refinery',
    limit: 5,
  },
  get_climate_time_series: {
    region: 'California',
    startYear: 2021,
    endYear: 2024,
    sector: 'electricity-generation',
  },
}

async function runToolTest(tool: any, customInput?: any) {
  printHeader(`Testing: ${tool.name}`)
  
  // Use custom input or example input
  const input = customInput || exampleTests[tool.name as keyof typeof exampleTests]
  
  if (!input) {
    log('⚠️  No example test available for this tool', 'yellow')
    return
  }
  
  log('Input:', 'blue')
  console.log(formatJSON(input))
  console.log()
  
  log('Running tool...', 'yellow')
  const startTime = Date.now()
  
  try {
    const result = await tool._call(input)
    const duration = Date.now() - startTime
    
    log(`✅ Tool executed successfully in ${duration}ms`, 'green')
    console.log()
    
    log('Output:', 'blue')
    console.log(formatJSON(result))
    console.log()
    
    // Save test result
    await saveTestResult(tool.name, input, result)
    
    return result
  } catch (error) {
    const duration = Date.now() - startTime
    log(`❌ Tool failed after ${duration}ms`, 'red')
    console.log()
    
    log('Error:', 'red')
    console.error(error)
    console.log()
    
    // Save error result
    await saveTestResult(tool.name, input, { error: String(error) })
  }
}

async function runInteractiveMode() {
  printHeader('LangChain Climate TRACE Tools - Interactive Test Suite')
  
  log('Available tools:', 'bright')
  console.log()
  
  climateTools.forEach((tool, index) => {
    printToolInfo(tool, index + 1)
  })
  
  log('Options:', 'bright')
  log('  a - Test all tools', 'cyan')
  log('  1-5 - Test specific tool', 'cyan')
  log('  q - Quit', 'cyan')
  console.log()
  
  // For automated testing, run all tools
  log('Running all tools with example data...', 'yellow')
  console.log()
  
  for (const tool of climateTools) {
    await runToolTest(tool)
    
    // Small delay between tests
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  
  printHeader('All tests completed!')
  log(`Test results saved to: .langchain-tests/`, 'green')
  console.log()
}

async function runQuickTest() {
  printHeader('Quick Test - Search Top Polluted Places in Louisiana')
  
  const tool = climateTools[0] // SearchTopPollutedPlacesTool
  await runToolTest(tool, {
    region: 'Louisiana',
    limit: 3,
  })
}

// Main execution
async function main() {
  const args = process.argv.slice(2)
  
  if (args.includes('--quick')) {
    await runQuickTest()
  } else if (args.includes('--help') || args.includes('-h')) {
    printHeader('LangChain Tools Test Script')
    console.log('Usage:')
    console.log('  npx tsx scripts/test-langchain-tools.ts           Run all tools')
    console.log('  npx tsx scripts/test-langchain-tools.ts --quick   Quick test')
    console.log('  npx tsx scripts/test-langchain-tools.ts --help    Show this help')
    console.log()
  } else {
    await runInteractiveMode()
  }
}

// Run the script
main().catch((error) => {
  log('Fatal error:', 'red')
  console.error(error)
  process.exit(1)
})

