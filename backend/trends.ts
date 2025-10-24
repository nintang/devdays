/**
 * trends.ts
 * 
 * Build time series trends with chart specs and LLM-generated notes.
 */

import { VizIntent } from "./viz_state";
import { Row, loadRows, filterRows, aggregate } from "./viz_data";
import { toLineSpec } from "./viz_spec";
import { makeShortNote } from "./notes";

/**
 * Build a trend visualization with chart spec and short note
 */
export async function buildTrend(
  intent: VizIntent
): Promise<{
  spec: object;
  dataset: Row[];
  note: string;
  metadata: {
    timeRange: { start: string; end: string };
    totalPoints: number;
    totalEmissions: number;
  };
}> {
  // Step 1: Load and filter data
  const allRows = loadRows();
  const filtered = filterRows(allRows, intent);
  
  if (filtered.length === 0) {
    return {
      spec: {},
      dataset: [],
      note: "No data found for the specified filters.",
      metadata: {
        timeRange: { start: "N/A", end: "N/A" },
        totalPoints: 0,
        totalEmissions: 0,
      },
    };
  }
  
  // Step 2: Aggregate by time grain and optional groupBy
  const grain = intent.grain || "month"; // Default to monthly
  const groupBy = intent.groupBy;
  
  const timeseries = aggregate(filtered, {
    grain,
    groupBy,
    metric: "emissions_t",
  });
  
  // Step 3: Build line chart spec
  const seriesKey = groupBy === "facility" ? "facility_code" :
                    groupBy === "org" ? "org_name" :
                    groupBy === "parish" ? "parish" :
                    groupBy === "source_type" ? "source_type" :
                    undefined;
  
  const spec = toLineSpec(timeseries, {
    x: "date",
    y: "value_t",
    seriesKey,
    title: buildTrendTitle(intent),
  });
  
  // Step 4: Generate short note
  const noteContext = {
    region: intent.filters.state,
    facility: intent.filters.facility_code,
    gas: intent.gas || "CO2",
    window: buildTimeWindow(intent),
  };
  
  // For note generation, aggregate to single series if multiple series present
  const noteTimeseries = groupBy
    ? aggregateForNote(timeseries)
    : timeseries.map(row => ({ date: row.date, value_t: row.value_t }));
  
  const note = await makeShortNote(noteTimeseries, noteContext);
  
  // Step 5: Calculate metadata
  const dates = timeseries.map(row => row.date).sort();
  const totalEmissions = timeseries.reduce((sum, row) => sum + row.value_t, 0);
  
  return {
    spec,
    dataset: timeseries,
    note,
    metadata: {
      timeRange: {
        start: dates[0] || "N/A",
        end: dates[dates.length - 1] || "N/A",
      },
      totalPoints: timeseries.length,
      totalEmissions,
    },
  };
}

/**
 * Build a trend title from intent
 */
function buildTrendTitle(intent: VizIntent): string {
  const parts: string[] = [];
  
  parts.push(intent.gas || "CO2");
  parts.push("Emissions Trend");
  
  if (intent.filters.facility_code) {
    parts.push(`- ${intent.filters.facility_code}`);
  } else if (intent.filters.parish) {
    parts.push(`- ${intent.filters.parish} Parish`);
  } else if (intent.filters.state) {
    parts.push(`- ${intent.filters.state}`);
  }
  
  return parts.join(" ");
}

/**
 * Build a time window description
 */
function buildTimeWindow(intent: VizIntent): string {
  const { year, month } = intent.filters;
  
  if (year && typeof year === "object") {
    return `${year.from}-${year.to}`;
  }
  
  if (year && typeof year === "number") {
    if (month && typeof month === "number") {
      return `${year}-${String(month).padStart(2, "0")}`;
    }
    return String(year);
  }
  
  return "all time";
}

/**
 * Aggregate multiple series into single for note generation
 */
function aggregateForNote(
  rows: Row[]
): Array<{ date: string; value_t: number }> {
  const grouped = new Map<string, number>();
  
  for (const row of rows) {
    const key = row.date;
    grouped.set(key, (grouped.get(key) || 0) + row.value_t);
  }
  
  const result: Array<{ date: string; value_t: number }> = [];
  
  for (const [date, value_t] of grouped) {
    result.push({ date, value_t });
  }
  
  result.sort((a, b) => a.date.localeCompare(b.date));
  
  return result;
}

/**
 * Optional: Add Climate TRACE reference overlay
 */
export async function addClimateTraceReference(
  spec: object,
  intent: VizIntent
): Promise<object> {
  // This would load Climate TRACE data from cache and overlay it
  // For MVP, return spec unchanged
  
  // TODO: Implement Climate TRACE overlay
  // const ctData = loadClimateTraceCache(intent);
  // const enhancedSpec = overlayReference(spec, ctData);
  
  return spec;
}

/**
 * Example usage:
 * 
 * const intent: VizIntent = {
 *   task: "trend",
 *   metric: "emissions_t",
 *   gas: "CO2",
 *   grain: "month",
 *   filters: {
 *     facility_code: "BAYOU-PLANT",
 *     year: { from: 2023, to: 2025 }
 *   },
 *   noteLength: "short"
 * };
 * 
 * const result = await buildTrend(intent);
 * // Returns: { spec, dataset, note, metadata }
 */
