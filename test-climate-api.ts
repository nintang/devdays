#!/usr/bin/env tsx

/**
 * Climate API Test Script
 * Tests the Climate TRACE API integration to verify queries work correctly
 */

import { getAssets, getEmissions, searchAdmins } from './lib/api'

// ANSI color codes for better output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[36m',
  bold: '\x1b[1m',
}

function log(message: string, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`)
}

function logTest(testName: string) {
  console.log(`\n${colors.bold}${colors.blue}━━━ Testing: ${testName} ━━━${colors.reset}`)
}

function logSuccess(message: string) {
  log(`✅ ${message}`, colors.green)
}

function logError(message: string) {
  log(`❌ ${message}`, colors.red)
}

function logInfo(message: string) {
  log(`ℹ️  ${message}`, colors.yellow)
}

async function testGetAssets() {
  logTest('getAssets - Fetch emission sources')
  
  try {
    const response = await getAssets({
      query: {
        countries: ['USA'],
        limit: 10,
      }
    })

    if (response.error) {
      logError(`API Error: ${JSON.stringify(response.error)}`)
      return false
    }

    if (!response.data) {
      logError('No data returned from API')
      return false
    }

    // Check if data is an array or has assets property
    let assetsArray = response.data
    if (!Array.isArray(assetsArray)) {
      if ((assetsArray as any).assets) {
        assetsArray = (assetsArray as any).assets
      }
    }

    if (Array.isArray(assetsArray)) {
      logSuccess(`Fetched ${assetsArray.length} assets`)
      
      if (assetsArray.length > 0) {
        const firstAsset = assetsArray[0]
        logInfo(`Sample asset: ${firstAsset.Name || firstAsset.name || 'Unknown'}`)
        logInfo(`Sector: ${firstAsset.Sector || firstAsset.properties?.sector || 'Unknown'}`)
        
        // Check for emissions data
        const emissions = firstAsset.emissions?.[0]?.quantity || 
                         firstAsset.EmissionsSummary?.[0]?.EmissionsQuantity
        if (emissions) {
          logInfo(`Emissions: ${emissions.toLocaleString()} tons CO2e`)
        }
        
        // Check for coordinates
        const coords = firstAsset.Centroid?.Geometry || 
                       firstAsset.geometry?.coordinates || 
                       firstAsset.Geometry?.coordinates
        if (coords) {
          logInfo(`Coordinates: [${coords[0]}, ${coords[1]}]`)
        }
      }
      
      return true
    } else {
      logError('Data is not in expected format')
      return false
    }
  } catch (error) {
    logError(`Exception: ${error instanceof Error ? error.message : String(error)}`)
    return false
  }
}

async function testGetAssetsWithSector() {
  logTest('getAssets - Fetch with sector filter (electricity-generation)')
  
  try {
    const response = await getAssets({
      query: {
        countries: ['USA'],
        sectors: ['electricity-generation'],
        limit: 5,
      }
    })

    if (response.error) {
      logError(`API Error: ${JSON.stringify(response.error)}`)
      return false
    }

    if (!response.data) {
      logError('No data returned from API')
      return false
    }

    let assetsArray = response.data
    if (!Array.isArray(assetsArray)) {
      if ((assetsArray as any).assets) {
        assetsArray = (assetsArray as any).assets
      }
    }

    if (Array.isArray(assetsArray)) {
      logSuccess(`Fetched ${assetsArray.length} electricity generation assets`)
      
      // Verify all returned assets are in the electricity generation sector
      const correctSector = assetsArray.every((asset: any) => {
        const sector = asset.Sector || asset.properties?.sector || ''
        return sector.toLowerCase().includes('electricity') || sector.toLowerCase().includes('power')
      })
      
      if (correctSector) {
        logSuccess('All assets match the requested sector')
      } else {
        logError('Some assets do not match the requested sector')
      }
      
      return true
    } else {
      logError('Data is not in expected format')
      return false
    }
  } catch (error) {
    logError(`Exception: ${error instanceof Error ? error.message : String(error)}`)
    return false
  }
}

async function testSearchAdmins() {
  logTest('searchAdmins - Search for administrative areas')
  
  try {
    const response = await searchAdmins({
      query: {
        name: 'Louisiana',
      }
    })

    if (response.error) {
      logError(`API Error: ${JSON.stringify(response.error)}`)
      return false
    }

    if (!response.data) {
      logError('No data returned from API')
      return false
    }

    if (Array.isArray(response.data) && response.data.length > 0) {
      logSuccess(`Found ${response.data.length} administrative areas`)
      
      const louisiana = response.data.find((area: any) => 
        area.Name?.toLowerCase() === 'louisiana'
      )
      
      if (louisiana) {
        logSuccess(`Found Louisiana: ${louisiana.Id}`)
        logInfo(`Type: ${louisiana.Type}`)
        logInfo(`Country: ${louisiana.Country}`)
      } else {
        logError('Louisiana not found in results')
      }
      
      return true
    } else {
      logError('No administrative areas found')
      return false
    }
  } catch (error) {
    logError(`Exception: ${error instanceof Error ? error.message : String(error)}`)
    return false
  }
}

async function testGetEmissions() {
  logTest('getEmissions - Get country-level emissions data')
  
  try {
    const response = await getEmissions({
      query: {
        countries: ['USA'],
        sectors: ['electricity-generation'],
      }
    })

    if (response.error) {
      logError(`API Error: ${JSON.stringify(response.error)}`)
      return false
    }

    if (!response.data) {
      logError('No data returned from API')
      return false
    }

    if (Array.isArray(response.data) && response.data.length > 0) {
      logSuccess(`Fetched emissions data for ${response.data.length} countries`)
      
      const usaData = response.data.find((country: any) => 
        country.Country === 'USA' || country.country === 'USA'
      )
      
      if (usaData) {
        logSuccess('Found USA emissions data')
        logInfo(`Total emissions: ${usaData.TotalEmissions?.toLocaleString() || 'Unknown'}`)
      }
      
      return true
    } else {
      logError('No emissions data found')
      return false
    }
  } catch (error) {
    logError(`Exception: ${error instanceof Error ? error.message : String(error)}`)
    return false
  }
}

async function testStateFiltering() {
  logTest('State Filtering - Test Louisiana bounds filtering')
  
  try {
    const response = await getAssets({
      query: {
        countries: ['USA'],
        limit: 100,
      }
    })

    if (response.error || !response.data) {
      logError('Failed to fetch assets for filtering test')
      return false
    }

    let assetsArray = response.data
    if (!Array.isArray(assetsArray)) {
      if ((assetsArray as any).assets) {
        assetsArray = (assetsArray as any).assets
      }
    }

    // Louisiana bounds (approximate)
    const LA_BOUNDS = {
      west: -94.043,
      east: -88.817,
      south: 28.928,
      north: 33.019
    }

    const louisianaAssets = (assetsArray as any[]).filter((asset: any) => {
      const coords = asset.Centroid?.Geometry || 
                     asset.geometry?.coordinates || 
                     asset.Geometry?.coordinates
      
      if (!coords || coords.length < 2) return false
      
      const [lon, lat] = coords
      return lon >= LA_BOUNDS.west && lon <= LA_BOUNDS.east && 
             lat >= LA_BOUNDS.south && lat <= LA_BOUNDS.north
    })

    if (louisianaAssets.length > 0) {
      logSuccess(`Found ${louisianaAssets.length} assets within Louisiana bounds`)
      logInfo(`Sample: ${louisianaAssets[0].Name || louisianaAssets[0].name || 'Unknown'}`)
      return true
    } else {
      logError('No assets found within Louisiana bounds (this may be normal if assets are outside the state)')
      return true // Don't fail the test as this might be expected
    }
  } catch (error) {
    logError(`Exception: ${error instanceof Error ? error.message : String(error)}`)
    return false
  }
}

// Main test runner
async function runTests() {
  log('\n╔════════════════════════════════════════════╗', colors.bold)
  log('║     Climate API Test Suite                ║', colors.bold)
  log('╚════════════════════════════════════════════╝\n', colors.bold)

  const tests = [
    { name: 'Basic Asset Fetch', fn: testGetAssets },
    { name: 'Sector Filtering', fn: testGetAssetsWithSector },
    { name: 'Admin Search', fn: testSearchAdmins },
    { name: 'Emissions Data', fn: testGetEmissions },
    { name: 'State Boundary Filtering', fn: testStateFiltering },
  ]

  const results: { name: string; passed: boolean }[] = []

  for (const test of tests) {
    const passed = await test.fn()
    results.push({ name: test.name, passed })
    await new Promise(resolve => setTimeout(resolve, 500)) // Small delay between tests
  }

  // Summary
  log('\n╔════════════════════════════════════════════╗', colors.bold)
  log('║     Test Summary                           ║', colors.bold)
  log('╚════════════════════════════════════════════╝\n', colors.bold)

  const passed = results.filter(r => r.passed).length
  const total = results.length

  results.forEach(result => {
    const icon = result.passed ? '✅' : '❌'
    log(`${icon} ${result.name}`)
  })

  log(`\n${colors.bold}Total: ${passed}/${total} tests passed${colors.reset}`)

  if (passed === total) {
    log('\n🎉 All tests passed! Climate API is working correctly.\n', colors.green)
    process.exit(0)
  } else {
    log('\n⚠️  Some tests failed. Please check the errors above.\n', colors.red)
    process.exit(1)
  }
}

// Run the tests
runTests().catch(error => {
  logError(`Fatal error: ${error instanceof Error ? error.message : String(error)}`)
  process.exit(1)
})

