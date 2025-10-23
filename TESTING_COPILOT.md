# Testing the AI Copilot

This document provides instructions for testing the AI Copilot functionality.

## Prerequisites

1. Make sure the development server is running:
   ```bash
   npm run dev
   ```

2. Ensure you have the required environment variables set in `.env.local`:
   ```
   OPENAI_API_KEY=your_openai_api_key
   LANGSMITH_API_KEY=your_langsmith_api_key (optional)
   LANGSMITH_TRACING=true (optional)
   ```

## Available Testing Scripts

### 1. Quick Single Query Test

Test a single query quickly:

```bash
npm run test:copilot:quick
```

Or with a custom query:

```bash
npm run test:copilot:quick "What are the top oil refineries in Texas?"
```

### 2. Comprehensive Test Suite

Run all test cases covering different tools:

```bash
npm run test:copilot
```

This will test:
- ✅ Search top polluted places
- ✅ Get emissions data
- ✅ Compare regions
- ✅ Search assets by type
- ✅ Climate time series
- ✅ And more...

## Example Test Queries

### Search Top Polluted Places
```
What are the top 5 most polluted places in California?
Show me the worst polluters in Louisiana
```

### Get Emissions Data
```
Get emissions data for Texas
What are the total emissions in Pennsylvania?
Give me a detailed breakdown of emissions in Florida by sector
```

### Compare Regions
```
Compare emissions between California, Texas, and New York
Which state has higher emissions, Louisiana or Florida?
```

### Search Assets by Type
```
Find power plants in Louisiana
List refineries in Texas
Show me chemical factories in New Jersey
```

### Climate Time Series
```
Show me emissions trends for Florida from 2018 to 2023
What are the historical emissions for California?
```

## Testing via UI

1. Navigate to http://localhost:3000/copilot
2. Select a state from the dropdown
3. Enter your query in the prompt input at the bottom
4. View results in the right sidebar
5. Click on locations to see them on the map

## Expected Behavior

### Successful Response
- ✅ HTTP 200 status
- ✅ Streaming response with text/plain content-type
- ✅ Tool calls visible in response data
- ✅ Structured data returned from tools

### Tool Detection
The copilot should automatically select the appropriate tool based on the query:

| Query Type | Tool Used |
|------------|-----------|
| "top polluted places" | `search_top_polluted_places` |
| "emissions data" | `get_emissions_data` |
| "compare regions" | `compare_regions` |
| "find power plants" | `search_assets_by_type` |
| "emissions over time" | `get_climate_time_series` |

## Troubleshooting

### Error: Connection Refused
- Make sure the dev server is running (`npm run dev`)
- Check that the server is running on port 3000

### Error: 500 Internal Server Error
- Check the server console for error messages
- Verify your OPENAI_API_KEY is set correctly
- Ensure the Climate TRACE API is accessible

### No Tool Calls Detected
- The model might be answering directly without using tools
- Try rephrasing the query to be more specific
- Check that tools are properly bound in the API route

### Slow Response
- Initial requests may be slower as the model loads
- Climate TRACE API requests can take time for large datasets
- Consider reducing the `limit` parameter in queries

## API Endpoint Details

**Endpoint:** `POST /api/langchain-copilot`

**Request Body:**
```json
{
  "messages": [
    {
      "role": "user",
      "content": "What are the top polluted places in California?"
    }
  ]
}
```

**Response:**
- Streaming text/plain response
- Uses Vercel AI SDK streaming format
- Contains both text and tool call results

## Available Climate Tools

1. **search_top_polluted_places**
   - Finds most polluted locations in a region
   - Parameters: `region`, `limit`, `sector` (optional)

2. **get_emissions_data**
   - Gets emissions statistics for a region
   - Parameters: `region`, `limit`, `year` (optional), `sector` (optional)

3. **compare_regions**
   - Compares emissions across multiple regions
   - Parameters: `regions[]`, `metric`, `sector` (optional)

4. **search_assets_by_type**
   - Searches for specific types of emission sources
   - Parameters: `region`, `assetType`, `limit`, `sector` (optional)

5. **get_climate_time_series**
   - Gets historical emissions data over time
   - Parameters: `region`, `startYear`, `endYear`, `sector` (optional)

## Next Steps

After successful testing:
- ✅ Verify all tools are working correctly
- ✅ Test edge cases (invalid regions, missing data)
- ✅ Check map visualization with returned data
- ✅ Test streaming behavior with long responses
- ✅ Verify error handling

