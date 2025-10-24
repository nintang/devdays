# Smart Visualization & Foresight — Backend MVP

A file-based TypeScript backend for intelligent emissions data visualization, trend analysis, and policy scenario modeling.

## 🎯 Ground Rules

- **NO DATABASE**: All data stored in files (JSONL/CSV/JSON)
- **Backend Only**: Returns chart specifications as JSON (Vega-Lite format)
- **LLM-Powered**: Uses OpenAI for natural language parsing and insight generation
- **Stateful**: Supports multi-turn conversations ("change to heat map")
- **Conservative**: All AI-generated notes use cautious language

## 📁 File Structure

```
backend/
├── viz_orchestrator.ts    # Main entry point - orchestrates the flow
├── viz_intent.ts          # NL query parsing (OpenAI)
├── viz_state.ts           # Session state management
├── viz_data.ts            # File-based data loading & aggregation
├── viz_spec.ts            # Chart specification builders (Vega-Lite)
├── trends.ts              # Time series trend analysis + notes
├── foresight.ts           # Policy scenario modeling
└── notes.ts               # LLM-generated insight notes (1-3 sentences)

data/
├── emissions_monthly.csv         # Primary data source
├── facilities_geo.json           # Facility locations
├── policy_lever_catalog.json     # Policy pattern catalog
├── emissions.jsonl               # Optional: canonical store
└── xwalk_*.json                  # Crosswalk tables

cache/
└── ct_emissions_*.json           # Optional: Climate TRACE reference data
```

## 🚀 Quick Start

### Prerequisites

```bash
npm install openai
# OR
yarn add openai
```

Set your OpenAI API key:
```bash
export OPENAI_API_KEY="sk-..."
```

### Basic Usage

```typescript
import { processQuery } from "./viz_orchestrator";

// Session ID for tracking state across turns
const sessionId = "user-123";

// First query: visualize
const result1 = await processQuery(
  "visualize CO2 emissions in February for Louisiana",
  sessionId
);
// Returns: { type: "bar", spec: {...}, dataset_sample: [...] }

// Follow-up: change chart type
const result2 = await processQuery(
  "change to heat map",
  sessionId
);
// Returns: { type: "heatmap", spec: {...} }

// Trend analysis with note
const result3 = await processQuery(
  "show trend for BAYOU-PLANT 2023-2025 with short note",
  sessionId
);
// Returns: { type: "trend", spec: {...}, note: "...", metadata: {...} }

// Policy scenario modeling
const result4 = await processQuery(
  "ban routine flaring statewide starting 2026; require quarterly LDAR for fugitive methane",
  sessionId
);
// Returns: { 
//   type: "foresight", 
//   policy: "...", 
//   scenarios: [
//     {name: "Optimistic", note: "...", spec: {...}},
//     {name: "Central", note: "...", spec: {...}},
//     {name: "Conservative", note: "...", spec: {...}}
//   ]
// }
```

## 📊 Core Capabilities

### 1. Smart Intent Parsing

Converts natural language to structured `VizIntent`:

```typescript
interface VizIntent {
  task: "visualize" | "trend" | "foresight";
  chartType?: "bar" | "line" | "heatmap" | "map";
  metric: "emissions_t";
  gas?: "CO2";
  grain?: "year" | "month" | "day";
  groupBy?: "state" | "parish" | "facility" | "org" | "source_type";
  filters: {
    state?: string;
    parish?: string;
    facility_code?: string;
    org_name?: string;
    year?: number | { from: number; to: number };
    month?: number | { from: number; to: number };
    source_type?: string;
  };
  compareToReference?: boolean;
  noteLength?: "short" | "brief";
  policyText?: string;
}
```

**Examples:**
- `"visualize CO2 in February for Louisiana"` → bar chart, filters: {month:2, state:"Louisiana"}
- `"show trend for ACME-LA-01"` → line chart, filters: {facility_code:"ACME-LA-01"}
- `"change to heat map"` → same filters, new chart type only

### 2. Stateful Conversations

The system remembers context across turns:

```typescript
// Turn 1
"visualize CO2 in February for Louisiana"
→ Creates intent with filters

// Turn 2  
"change to heat map"
→ Keeps filters, changes chartType only

// Turn 3
"add parish filter for Calcasieu"
→ Merges new filter with existing
```

### 3. Trend Analysis with Notes

Returns time series + LLM-generated insights:

```typescript
{
  "type": "trend",
  "spec": { /* Vega-Lite line chart */ },
  "note": "Emissions fell ~20% from Jan to Feb, then partially rebounded in Mar. The February dip is driven by BAYOU-PLANT fugitive sources.",
  "metadata": {
    "timeRange": { "start": "2024-01-01", "end": "2024-03-01" },
    "totalPoints": 6,
    "totalEmissions": 583.0
  }
}
```

### 4. Policy Scenario Modeling

Generates up to 3 scenarios with varying adherence levels:

```typescript
{
  "type": "foresight",
  "policy": "Ban routine flaring statewide in 2026",
  "scenarios": [
    {
      "name": "Optimistic",
      "assumptions": [/* 100% adherence */],
      "note": "Under full adherence, flared emissions decline sharply after 2026...",
      "spec": { /* line chart 2024-2030 */ }
    },
    {
      "name": "Central",
      "assumptions": [/* 60% adherence */],
      "note": "Moderate compliance yields gradual reductions post-2026...",
      "spec": { /* line chart */ }
    },
    {
      "name": "Conservative",
      "assumptions": [/* 30% adherence */],
      "note": "Partial adherence leads to smaller reductions...",
      "spec": { /* line chart */ }
    }
  ]
}
```

## 🔧 Data Flow

```
User Query
    ↓
[viz_intent.ts] ← OpenAI
    ↓
VizIntent (structured)
    ↓
[viz_orchestrator.ts]
    ↓
Route by task:
├─ visualize → [viz_data.ts] → [viz_spec.ts] → Chart JSON
├─ trend     → [trends.ts] → [notes.ts] ← OpenAI → Chart + Note
└─ foresight → [foresight.ts] → [notes.ts] ← OpenAI → Scenarios
    ↓
[viz_state.ts]
    ↓
Update session state
    ↓
Return response to frontend
```

## 📝 Chart Specifications

All charts return Vega-Lite JSON specs that any frontend can render:

### Bar Chart
```json
{
  "$schema": "https://vega.github.io/schema/vega-lite/v5.json",
  "mark": "bar",
  "encoding": {
    "x": {"field": "facility_code", "type": "ordinal"},
    "y": {"field": "value_t", "type": "quantitative"}
  }
}
```

### Line Chart
```json
{
  "$schema": "https://vega.github.io/schema/vega-lite/v5.json",
  "mark": {"type": "line", "point": true},
  "encoding": {
    "x": {"field": "date", "type": "temporal"},
    "y": {"field": "value_t", "type": "quantitative"}
  }
}
```

### Heatmap
```json
{
  "$schema": "https://vega.github.io/schema/vega-lite/v5.json",
  "mark": "rect",
  "encoding": {
    "x": {"field": "month", "type": "ordinal"},
    "y": {"field": "facility", "type": "ordinal"},
    "color": {"field": "value", "type": "quantitative"}
  }
}
```

### Map (Bubble)
```json
{
  "$schema": "https://vega.github.io/schema/vega-lite/v5.json",
  "layer": [
    {/* base map */},
    {
      "mark": "circle",
      "encoding": {
        "longitude": {"field": "longitude"},
        "latitude": {"field": "latitude"},
        "size": {"field": "size"}
      }
    }
  ]
}
```

## 🎓 Example Queries

### Visualization
- `"visualize CO2 emissions in February for Louisiana"`
- `"show me Point source emissions by facility"`
- `"compare emissions across parishes"`
- `"map emissions in East Baton Rouge"`

### Follow-ups
- `"change to heat map"`
- `"switch to line chart"`
- `"show as bar chart"`

### Trends
- `"show trend for BAYOU-PLANT 2023-2025"`
- `"time series of CO2 at ACME-LA-01 with short note"`
- `"emissions over time for Louisiana"`

### Foresight
- `"ban routine flaring statewide starting 2026"`
- `"require quarterly LDAR for fugitive methane beginning 2027"`
- `"implement carbon capture at Point sources by 2028"`

## 🔒 Safety & Safeguards

### Conservative Language
All LLM-generated notes use:
- `"likely"`, `"may"`, `"appears"`, `"suggests"`
- Never `"will"`, `"definitely"`, `"guaranteed"`

### Data Validation
- All filters validated before querying
- Empty results return clear error messages
- Type checking on all data operations

### Rate Limiting
- OpenAI calls use low temperature (0.2-0.3) for consistency
- Max tokens limited (150) to force brevity
- Fallback to rule-based parsing if LLM fails

## 🧪 Testing

```typescript
// Test basic visualization
const result = await processQuery(
  "visualize CO2 in February for Louisiana",
  "test-session"
);
assert(result.type === "bar");
assert(result.dataset_sample.length > 0);

// Test follow-up
const result2 = await processQuery(
  "change to heat map",
  "test-session"
);
assert(result2.type === "heatmap");

// Test trend
const result3 = await processQuery(
  "show trend for BAYOU-PLANT 2023-2025",
  "test-session"
);
assert(result3.type === "trend");
assert(result3.note.length > 0);
assert(result3.note.length < 500); // Should be brief

// Test foresight
const result4 = await processQuery(
  "ban routine flaring in 2026",
  "test-session"
);
assert(result4.type === "foresight");
assert(result4.scenarios.length <= 3);
assert(result4.scenarios.every(s => s.note));
```

## 🎯 Acceptance Checklist

- ✅ Parse simple NL commands into VizIntent
- ✅ "change to heat map" mutates only chart type (stateful)
- ✅ Return chart JSON specs (Vega-Lite), not images
- ✅ Short notes for trends (1-3 sentences)
- ✅ Use file data only; no DB
- ✅ Foresight returns ≤3 scenarios
- ✅ Transparent assumptions and conservative language
- ✅ Optional: Climate TRACE reference overlay

## 🚧 Future Enhancements

1. **Climate TRACE Integration**: Overlay reference data in trends
2. **Caching**: Cache aggregated results for common queries
3. **Export**: Generate CSV/PDF reports from chart specs
4. **Advanced Scenarios**: Multi-lever policies, interaction effects
5. **Real-time Updates**: WebSocket support for live data
6. **User Preferences**: Save favorite views, default filters

## 📚 API Reference

### Main Entry Point

```typescript
processQuery(query: string, sessionId: string): Promise<Response>
```

**Response Types:**

```typescript
type Response = 
  | VisualizeResponse
  | TrendResponse
  | ForesightResponse
  | ErrorResponse;

interface VisualizeResponse {
  type: "bar" | "line" | "heatmap" | "map";
  spec: object;              // Vega-Lite JSON
  dataset_sample: any[];     // First 10 rows
}

interface TrendResponse {
  type: "trend";
  spec: object;
  dataset_sample: any[];
  note: string;              // 1-3 sentences
  metadata: {
    timeRange: { start: string; end: string };
    totalPoints: number;
    totalEmissions: number;
  };
}

interface ForesightResponse {
  type: "foresight";
  policy: string;
  scenarios: Array<{
    name: "Optimistic" | "Central" | "Conservative";
    assumptions: PolicyLever[];
    note: string;
    spec: object;
  }>;
  metadata: {
    baselineTotal: number;
  };
}

interface ErrorResponse {
  type: string;
  error: string;
}
```

## 📞 Support

For questions or issues:
1. Check the inline JSDoc comments in each module
2. Review example usage in module footers
3. Inspect dummy data files in `data/` folder

## 📄 License

MIT

---

**Built with ❤️ for emissions transparency and policy impact analysis.**
