ABOUT Project:

Climate data visualization platform with AI-powered copilot for exploring emissions data.

Sectors:
- Power
- Transportation
- Manufacturing
- Agriculture
- Forestry and Land Use
- Buildings
- Waste
- And more...

## Setup

### Environment Variables

Create a `.env.local` file in the project root with the following variables:

```bash
# OpenAI API Key (required for AI Copilot)
OPENAI_API_KEY=your_openai_api_key_here

# Mapbox Access Token (required for map visualization)
NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=your_mapbox_access_token_here
```

1. Get your OpenAI API key from [OpenAI Platform](https://platform.openai.com/api-keys)
2. Get your Mapbox access token from [Mapbox](https://account.mapbox.com)
3. Add both to `.env.local`
4. Restart the development server

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

## Climate AI Copilot

The Copilot page features an intelligent assistant that helps you explore climate and emissions data through natural language queries.

### Features

1. **Natural Language Queries**: Ask questions in plain English
   - "Show me the top 5 most polluted places in Louisiana"
   - "What are the total emissions from power plants in Texas?"
   - "Compare Louisiana and Texas emissions over the last 5 years"

2. **Action Tracker**: Right sidebar shows all actions
   - Location lists with map markers
   - Statistical summaries
   - Interactive charts
   - Q&A history

3. **Interactive Map**: 
   - State/county visualization
   - Dynamic markers for emission sources
   - Click locations to see details
   - Auto-focus on search results

4. **Data Visualization**:
   - Bar charts for comparisons
   - Line charts for time series
   - Area charts for trends
   - Statistical cards for key metrics

### Available Actions

The AI can perform these actions:

- **searchTopPollutedPlaces**: Find most polluted locations
- **getEmissionsData**: Get statistics for a region
- **compareRegions**: Compare multiple regions
- **searchAssetsByType**: Find emission sources (power plants, etc.)
- **getClimateTimeSeries**: Historical data over time
- **answerQuestion**: General climate questions

### Example Queries

```
"What are the top 10 emission sources in California?"
"Show me power plants in Louisiana"
"Compare emissions between Texas and California from 2015 to 2023"
"What sectors contribute most to emissions in New York?"
"Find all manufacturing facilities in the Midwest"
```

## Data Source

Climate data is sourced from the [Climate TRACE API](https://climatetrace.org/), providing comprehensive emissions data across sectors and regions.