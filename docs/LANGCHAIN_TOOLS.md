# LangChain Climate TRACE Tools

This document provides comprehensive information about the LangChain tools for Climate TRACE API integration.

## Overview

The LangChain integration provides reusable, testable tools for querying Climate TRACE emissions data. These tools can be used independently or as part of an AI agent for climate data analysis.

## Available Tools

### 1. SearchTopPollutedPlacesTool

Find the most polluted locations in a region based on emissions data.

**Name:** `search_top_polluted_places`

**Parameters:**
- `region` (string, required): State name (e.g., "Louisiana", "TX", "California")
- `limit` (number, optional): Number of top polluters to return (default: 5)
- `sector` (string, optional): Filter by sector (e.g., "oil-and-gas", "power")

**Returns:**
```typescript
{
  locations: Array<{
    id: number
    name: string
    coordinates: [longitude, latitude]
    emissions: number
    sector: string
    properties: object
  }>
  total: number
  region: string
}
```

**Example Usage:**
```typescript
import { SearchTopPollutedPlacesTool } from '@/lib/langchain/tools/climate-trace'

const tool = new SearchTopPollutedPlacesTool()
const result = await tool._call({
  region: 'Louisiana',
  limit: 10,
  sector: 'oil-and-gas'
})
```

### 2. GetEmissionsDataTool

Get comprehensive emissions statistics and metrics for a region.

**Name:** `get_emissions_data`

**Parameters:**
- `region` (string, required): State name
- `limit` (number, optional): Number of sources to include (default: 100)
- `year` (number, optional): Specific year for data
- `sector` (string, optional): Filter by sector
- `gas` (string, optional): Type of gas (co2, ch4, n2o, co2e)

**Returns:**
```typescript
{
  region: string
  totalEmissions: number
  assetCount: number
  year?: number
  sector?: string
  breakdown: Array<{
    Sector: string
    Emissions: number
    AssetCount: number
  }>
  locations: Array<LocationPoint>
}
```

**Example Usage:**
```typescript
import { GetEmissionsDataTool } from '@/lib/langchain/tools/climate-trace'

const tool = new GetEmissionsDataTool()
const result = await tool._call({
  region: 'Texas',
  limit: 50,
  sector: 'manufacturing'
})
```

### 3. CompareRegionsTool

Compare emissions across multiple regions.

**Name:** `compare_regions`

**Parameters:**
- `regions` (string[], required): Array of region names to compare
- `metric` (string, optional): Metric to compare (default: "total_emissions")
- `years` (number[], optional): Years to include
- `sector` (string, optional): Sector filter

**Returns:**
```typescript
{
  regions: string[]
  metric: string
  comparisonData: Array<{
    region: string
    value: number
    trend: "up" | "down" | "stable"
  }>
}
```

**Example Usage:**
```typescript
import { CompareRegionsTool } from '@/lib/langchain/tools/climate-trace'

const tool = new CompareRegionsTool()
const result = await tool._call({
  regions: ['Louisiana', 'Texas', 'California'],
  metric: 'total_emissions'
})
```

### 4. SearchAssetsByTypeTool

Search for specific types of emission sources.

**Name:** `search_assets_by_type`

**Parameters:**
- `region` (string, required): Region to search within
- `assetType` (string, required): Type of asset (e.g., "power plants", "refineries")
- `limit` (number, optional): Number of results (default: 10)
- `sector` (string, optional): Sector filter

**Returns:**
```typescript
{
  assets: Array<{
    id: number
    name: string
    coordinates: [number, number]
    emissions: number
    sector: string
    type: string
  }>
  region: string
  assetType: string
}
```

### 5. GetClimateTimeSeriesDataTool

Get historical emissions data over time.

**Name:** `get_climate_time_series`

**Parameters:**
- `region` (string, required): Region name
- `startYear` (number, required): Start year
- `endYear` (number, required): End year
- `sector` (string, optional): Sector filter
- `gas` (string, optional): Gas type

**Returns:**
```typescript
{
  region: string
  startYear: number
  endYear: number
  data: Array<{
    year: number
    value: number
    label: string
  }>
  sector?: string
  totalDataPoints: number
  disclaimer: string
}
```

**Note:** Current API limitation shows current totals, not historical year-by-year changes.

## Testing Tools

### Interactive Test Script

Run the comprehensive test suite:

```bash
npx tsx scripts/test-langchain-tools.ts
```

Options:
- `--quick` - Run quick test
- `--help` - Show help

### Simple Test Script

Run basic tool tests:

```bash
npx tsx scripts/test-simple.ts
```

This will:
1. Test SearchTopPollutedPlacesTool with Louisiana data
2. Test GetEmissionsDataTool with Texas data
3. Test the simple agent (if OPENAI_API_KEY is set)

### Unit Tests

Run the unit test suite:

```bash
npm test lib/langchain/tools/__tests__/climate-trace.test.ts
```

## LangSmith Setup

To enable LangSmith tracing for observability:

1. Sign up at [LangSmith](https://smith.langchain.com/)
2. Get your API key
3. Add to `.env.local`:

```env
LANGCHAIN_TRACING_V2=true
LANGCHAIN_API_KEY=your_langsmith_api_key
LANGCHAIN_PROJECT=devdays-climate-copilot
```

4. Run your tools/agent - traces will appear in LangSmith dashboard

## Using Tools with an Agent

### Simple Agent

```typescript
import { invokeClimateAgentSimple } from '@/lib/langchain/agents/simple-climate-agent'

const result = await invokeClimateAgentSimple(
  "What are the top 5 emission sources in Louisiana?",
  { selectedState: "Louisiana" }
)
```

### Full Agent (requires additional setup)

```typescript
import { createClimateAgent } from '@/lib/langchain/agents/climate-agent'

const agent = await createClimateAgent({
  selectedState: "Louisiana",
  temperature: 0.7
})

const result = await agent.invoke({
  input: "Compare emissions between Louisiana and Texas"
})
```

## Adding New Tools

To create a new Climate TRACE tool:

1. Extend `StructuredTool` from `@langchain/core/tools`
2. Define your Zod schema for parameters
3. Implement the `_call` method
4. Add to `lib/langchain/tools/index.ts`

Example:

```typescript
import { StructuredTool } from "@langchain/core/tools"
import { z } from "zod"

export class MyNewTool extends StructuredTool {
  name = "my_new_tool"
  description = "Description of what this tool does"
  schema = z.object({
    parameter: z.string().describe("Parameter description"),
  })

  async _call(input: z.infer<typeof this.schema>) {
    // Your implementation here
    return { result: "data" }
  }
}
```

## Configuration

Edit `langchain.config.ts` to adjust:

- Default models
- Temperature settings
- Timeout configurations
- Feature flags

```typescript
export const langchainConfig = {
  models: {
    default: "gpt-4o-mini",
    temperature: 0.7,
  },
  // ... more config
}
```

## Example Queries

Here are some example queries that work well with the tools:

1. **"What are the top 10 emission sources in Louisiana?"**
   - Uses: SearchTopPollutedPlacesTool
   - Returns: List of facilities with coordinates

2. **"Show me emissions data for Texas"**
   - Uses: GetEmissionsDataTool
   - Returns: Total emissions, sector breakdown, locations

3. **"Compare Louisiana, Texas, and California emissions"**
   - Uses: CompareRegionsTool
   - Returns: Comparative data across regions

4. **"Find all refineries in Louisiana"**
   - Uses: SearchAssetsByTypeTool
   - Returns: List of refineries with emissions data

5. **"Show emissions trends from 2021 to 2024 in California"**
   - Uses: GetClimateTimeSeriesDataTool
   - Returns: Time series data (note: current limitation)

## Test Results

Test results are automatically saved to `.langchain-tests/` directory when using the test scripts. Each result includes:

- Tool name
- Timestamp
- Input parameters
- Output data

## Troubleshooting

### Tool returns empty results

- Check that the region name is valid (US state)
- Verify the Climate TRACE API is accessible
- Check for any API rate limits

### "Cannot find module" errors

- Ensure all LangChain packages are installed:
  ```bash
  npm install langchain @langchain/openai @langchain/core langsmith
  ```

### Agent not using tools

- Check that OPENAI_API_KEY is set in environment
- Verify the model supports function calling (gpt-4o-mini, gpt-4o)
- Check LangSmith traces for debugging

## Performance Notes

- Tool execution typically takes 200-500ms
- Most time is spent fetching source details (coordinates)
- Results are limited to avoid long processing times
- Consider caching for frequently accessed regions

## API Limitations

- Monthly data available from January 2021 onwards
- Annual data available from 2021 onwards
- Time series currently shows current totals, not historical changes
- Some facilities may not have coordinate data

## Support

For issues or questions:
- Check the test scripts for working examples
- Review LangSmith traces for debugging
- See Climate TRACE API docs: https://api.climatetrace.org

