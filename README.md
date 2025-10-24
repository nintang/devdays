# Vera - Verification, Emissions Reporting & Accountability

Emissions data visualization platform with AI-powered copilot for exploring and analyzing emissions data.

## Features

### 🗺️ Dashboard
Interactive map-based visualization of emissions data across US states and facilities. Filter by sector, view emissions heatmaps, and explore detailed facility information.

### 🤖 AI Copilot
Natural language interface for querying emissions data. Ask questions like "Show me power plants in Louisiana" or "Compare emissions between states" and get instant visualizations and insights.

### 📊 Reports (NEW!)
Upload and compare facility emissions reports with Climate TRACE satellite data for transparency verification. Perfect for:
- **Companies**: Verify self-reported emissions against independent data
- **Researchers**: Analyze multiple facilities and identify patterns
- **Regulators**: Validate compliance and prioritize inspections

**Key Capabilities**:
- Upload CSV or JSON emissions reports
- Automatic matching with Climate TRACE database
- Visual comparison with bar charts and scatter plots
- Verification status badges (Verified, Minor/Major Discrepancy)
- Sample data generation for testing
- Downloadable templates

See [REPORTS_FEATURE.md](./REPORTS_FEATURE.md) for detailed documentation.

### Sectors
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

# Tavily API Key (optional - enables web search for climate questions)
TAVILY_API_KEY=your_tavily_api_key_here
```

1. Get your OpenAI API key from [OpenAI Platform](https://platform.openai.com/api-keys)
2. Get your Mapbox access token from [Mapbox](https://account.mapbox.com)
3. (Optional) Get your Tavily API key from [Tavily](https://tavily.com) for enhanced climate Q&A with web search
4. Add to `.env.local`
5. Restart the development server

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

## AI Copilot

The Copilot page features an intelligent assistant that helps you explore emissions data and facility information through natural language queries.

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
- **answerQuestion**: General emissions and climate questions with web search (uses Tavily to find up-to-date information from trusted sources like EPA, NOAA, Climate TRACE, IPCC, etc.)
- **researchFacility**: Get detailed facility information including emissions data, location, and operational details

### Example Queries

**Data Queries:**
```
"What are the top 10 emission sources in California?"
"Show me power plants in Louisiana"
"Compare emissions between Texas and California from 2015 to 2023"
"What sectors contribute most to emissions in New York?"
"Find all manufacturing facilities in the Midwest"
```

**General Climate Questions (uses web search):**
```
"What are the latest climate change trends?"
"How does carbon capture technology work?"
"What is the Paris Agreement's emission reduction target?"
"What are the health impacts of air pollution?"
"How do electric vehicles compare to gas cars in emissions?"
```

## Data Source

Climate data is sourced from the [Climate TRACE API](https://climatetrace.org/), providing comprehensive emissions data across sectors and regions.