/**
 * viz_orchestrator.ts
 * 
 * Main orchestrator that ties everything together.
 * Handles the flow: NL query → Intent → Data → Chart → Response
 */

import { parseIntent, validateIntent } from "./viz_intent";
import {
  VizIntent,
  VizState,
  getVizState,
  updateVizState,
  inferChartType,
} from "./viz_state";
import { loadRows, filterRows, aggregate, normalizeForHeatmap } from "./viz_data";
import { toBarSpec, toLineSpec, toHeatmapSpec, toMapSpec } from "./viz_spec";
import { buildTrend } from "./trends";
import { makeScenarios } from "./foresight";

/**
 * Main entry point: process a user query
 */
export async function processQuery(
  query: string,
  sessionId: string
): Promise<{
  type: "bar" | "line" | "heatmap" | "map" | "trend" | "foresight";
  spec?: object;
  dataset_sample?: any[];
  note?: string;
  scenarios?: any[];
  policy?: string;
  metadata?: any;
  error?: string;
}> {
  try {
    // Step 1: Get previous state
    const prevState = getVizState(sessionId);
    
    // Step 2: Parse query into intent
    let intent = await parseIntent(query, prevState);
    intent = validateIntent(intent);
    
    // Step 3: Route to appropriate handler
    let result: any;
    
    if (intent.task === "trend") {
      result = await handleTrend(intent, sessionId);
    } else if (intent.task === "foresight") {
      result = await handleForesight(intent, sessionId);
    } else {
      // task === "visualize"
      result = await handleVisualize(intent, sessionId);
    }
    
    // Step 4: Update state
    updateVizState(sessionId, {
      lastIntent: intent,
      lastDataset: result.dataset_sample || result.dataset,
      lastSpec: result.spec,
    });
    
    return result;
  } catch (error: any) {
    console.error("Error processing query:", error);
    return {
      type: "bar",
      error: error.message || "An error occurred processing your request",
    };
  }
}

/**
 * Handle visualization task
 */
async function handleVisualize(
  intent: VizIntent,
  sessionId: string
): Promise<any> {
  // Load and filter data
  const rows = loadRows();
  const filtered = filterRows(rows, intent);
  
  if (filtered.length === 0) {
    return {
      type: "bar",
      error: "No data found for the specified filters",
      spec: {},
      dataset_sample: [],
    };
  }
  
  // Infer chart type if not specified
  const chartType = intent.chartType || inferChartType(intent);
  
  // Build chart based on type
  if (chartType === "bar") {
    return buildBarChart(filtered, intent);
  } else if (chartType === "line") {
    return buildLineChart(filtered, intent);
  } else if (chartType === "heatmap") {
    return buildHeatmapChart(filtered, intent);
  } else if (chartType === "map") {
    return buildMapChart(filtered, intent);
  }
  
  throw new Error(`Unsupported chart type: ${chartType}`);
}

/**
 * Build bar chart response
 */
function buildBarChart(rows: any[], intent: VizIntent): any {
  // Determine grouping
  const groupBy = intent.groupBy || "facility";
  const grain = intent.grain;
  
  // Aggregate
  const aggregated = aggregate(rows, {
    grain,
    groupBy: groupBy as any,
    metric: "emissions_t",
  });
  
  // Build spec
  const xField = groupBy === "facility" ? "facility_code" :
                groupBy === "org" ? "org_name" :
                groupBy === "parish" ? "parish" :
                groupBy === "source_type" ? "source_type" :
                "facility_code";
  
  const spec = toBarSpec(aggregated, {
    x: xField,
    y: "value_t",
    title: buildChartTitle(intent, "Bar Chart"),
  });
  
  // Sample for response
  const sample = aggregated.slice(0, 10);
  
  return {
    type: "bar",
    spec,
    dataset_sample: sample,
  };
}

/**
 * Build line chart response
 */
function buildLineChart(rows: any[], intent: VizIntent): any {
  // Aggregate by time
  const grain = intent.grain || "month";
  const groupBy = intent.groupBy;
  
  const aggregated = aggregate(rows, {
    grain: grain as any,
    groupBy: groupBy as any,
    metric: "emissions_t",
  });
  
  // Build spec
  const seriesKey = groupBy === "facility" ? "facility_code" :
                    groupBy === "org" ? "org_name" :
                    groupBy === "parish" ? "parish" :
                    groupBy === "source_type" ? "source_type" :
                    undefined;
  
  const spec = toLineSpec(aggregated, {
    x: "date",
    y: "value_t",
    seriesKey,
    title: buildChartTitle(intent, "Line Chart"),
  });
  
  return {
    type: "line",
    spec,
    dataset_sample: aggregated.slice(0, 10),
  };
}

/**
 * Build heatmap chart response
 */
function buildHeatmapChart(rows: any[], intent: VizIntent): any {
  // Determine dimensions
  const dimX = intent.groupBy === "facility" ? "facility" :
               intent.groupBy === "parish" ? "parish" :
               "month";
  
  const dimY = dimX === "month" ? "facility" : "month";
  
  const heatmapData = normalizeForHeatmap(rows, dimX as any, dimY as any);
  
  const spec = toHeatmapSpec(heatmapData, {
    xLabel: dimX.charAt(0).toUpperCase() + dimX.slice(1),
    yLabel: dimY.charAt(0).toUpperCase() + dimY.slice(1),
    title: buildChartTitle(intent, "Heatmap"),
  });
  
  return {
    type: "heatmap",
    spec,
  };
}

/**
 * Build map chart response
 */
function buildMapChart(rows: any[], intent: VizIntent): any {
  const spec = toMapSpec(rows, {
    title: buildChartTitle(intent, "Map"),
    sizeField: "value_t",
    colorField: intent.groupBy === "source_type" ? "source_type" : undefined,
  });
  
  return {
    type: "map",
    spec,
    dataset_sample: rows.slice(0, 10),
  };
}

/**
 * Handle trend analysis task
 */
async function handleTrend(intent: VizIntent, sessionId: string): Promise<any> {
  const result = await buildTrend(intent);
  
  return {
    type: "trend",
    spec: result.spec,
    dataset_sample: result.dataset.slice(0, 10),
    note: result.note,
    metadata: result.metadata,
  };
}

/**
 * Handle foresight/scenario task
 */
async function handleForesight(intent: VizIntent, sessionId: string): Promise<any> {
  if (!intent.policyText) {
    throw new Error("Policy text required for foresight analysis");
  }
  
  const result = await makeScenarios(intent.policyText, intent);
  
  return {
    type: "foresight",
    policy: result.policy,
    scenarios: result.scenarios.map(scenario => ({
      name: scenario.name,
      assumptions: scenario.assumptions,
      note: scenario.note,
      spec: scenario.chartSpec,
    })),
    metadata: {
      baselineTotal: result.baselineTotal,
    },
  };
}

/**
 * Build a chart title from intent
 */
function buildChartTitle(intent: VizIntent, chartType: string): string {
  const parts: string[] = [];
  
  parts.push(chartType);
  parts.push("-");
  parts.push(intent.gas || "CO2");
  parts.push("Emissions");
  
  if (intent.filters.facility_code) {
    parts.push(`(${intent.filters.facility_code})`);
  } else if (intent.filters.parish) {
    parts.push(`(${intent.filters.parish} Parish)`);
  } else if (intent.filters.state) {
    parts.push(`(${intent.filters.state})`);
  }
  
  return parts.join(" ");
}

/**
 * Example usage:
 * 
 * // First query
 * const result1 = await processQuery(
 *   "visualize CO2 emissions in February for Louisiana",
 *   "session-123"
 * );
 * // Returns: { type: "bar", spec: {...}, dataset_sample: [...] }
 * 
 * // Follow-up
 * const result2 = await processQuery(
 *   "change to heat map",
 *   "session-123"
 * );
 * // Returns: { type: "heatmap", spec: {...} }
 * 
 * // Trend
 * const result3 = await processQuery(
 *   "show trend for BAYOU-PLANT 2023-2025 with short note",
 *   "session-123"
 * );
 * // Returns: { type: "trend", spec: {...}, note: "..." }
 * 
 * // Foresight
 * const result4 = await processQuery(
 *   "ban routine flaring statewide starting 2026",
 *   "session-123"
 * );
 * // Returns: { type: "foresight", policy: "...", scenarios: [...] }
 */
