/**
 * viz_state.ts
 * 
 * Manages the stateful conversation context for visualization.
 * Allows follow-up commands like "change to heat map" to work seamlessly.
 */

/**
 * What the user asked (parsed from natural language)
 */
export interface VizIntent {
  task: "visualize" | "trend" | "foresight";
  chartType?: "bar" | "line" | "heatmap" | "map"; // optional; can be inferred
  metric: "emissions_t"; // metric tonnes
  gas?: "CO2"; // MVP focuses on CO2
  grain?: "year" | "month" | "day"; // time resolution
  groupBy?: "state" | "parish" | "facility" | "org" | "source_type";
  filters: {
    state?: string; // e.g., "Louisiana"
    parish?: string; // e.g., "East Baton Rouge"
    facility_code?: string; // e.g., "ACME-LA-01"
    org_name?: string; // e.g., "Acme Corp"
    year?: number | { from: number; to: number };
    month?: number | { from: number; to: number };
    source_type?: string; // "Point" | "Fugitive" | "Flared"
  };
  compareToReference?: boolean; // include Climate TRACE overlay (optional)
  noteLength?: "short" | "brief"; // 1–3 sentences max
  policyText?: string; // for foresight tasks
}

/**
 * What we hold between turns (so "change to heat map" works)
 */
export interface VizState {
  lastIntent?: VizIntent;
  lastDataset?: any[]; // normalized rows used to build the last chart
  lastSpec?: object; // chart JSON spec we returned
  sessionId?: string; // for tracking multi-turn conversations
  timestamp?: Date;
}

/**
 * In-memory state store (per session)
 * In production, this would be Redis or similar
 */
const vizStates = new Map<string, VizState>();

/**
 * Get the current visualization state for a session
 */
export function getVizState(sessionId: string): VizState | undefined {
  return vizStates.get(sessionId);
}

/**
 * Update the visualization state for a session
 */
export function updateVizState(sessionId: string, updates: Partial<VizState>): VizState {
  const current = vizStates.get(sessionId) || { sessionId };
  const updated = {
    ...current,
    ...updates,
    timestamp: new Date(),
  };
  vizStates.set(sessionId, updated);
  return updated;
}

/**
 * Clear a session's state
 */
export function clearVizState(sessionId: string): void {
  vizStates.delete(sessionId);
}

/**
 * Create a new intent by merging with previous (for follow-up commands)
 */
export function mergeIntent(prev: VizIntent | undefined, updates: Partial<VizIntent>): VizIntent {
  if (!prev) {
    // First command - need all required fields
    return {
      task: updates.task || "visualize",
      metric: "emissions_t",
      gas: updates.gas || "CO2",
      filters: updates.filters || {},
      ...updates,
    };
  }

  // Follow-up command - merge with previous
  return {
    ...prev,
    ...updates,
    filters: {
      ...prev.filters,
      ...(updates.filters || {}),
    },
  };
}

/**
 * Infer default chart type based on intent
 */
export function inferChartType(intent: VizIntent): "bar" | "line" | "heatmap" | "map" {
  if (intent.chartType) {
    return intent.chartType;
  }

  // If task is trend, default to line
  if (intent.task === "trend") {
    return "line";
  }

  // If groupBy is time-based (grain), default to line
  if (intent.grain === "month" || intent.grain === "year") {
    return "line";
  }

  // If we have geo data and groupBy facility/parish, could be map
  if (intent.groupBy === "facility" || intent.groupBy === "parish") {
    // Default to bar, but could infer map if lat/lon present
    return "bar";
  }

  // Default to bar for categorical comparisons
  return "bar";
}

/**
 * Example state transitions:
 * 
 * Turn 1: "visualize CO2 in February for Louisiana"
 *   → Create new intent with filters
 *   → Store in state
 * 
 * Turn 2: "change to heat map"
 *   → Retrieve previous intent
 *   → Merge with {chartType: "heatmap"}
 *   → Keep same filters
 * 
 * Turn 3: "show trend for BAYOU-PLANT"
 *   → New task="trend"
 *   → Merge filters with {facility_code: "BAYOU-PLANT"}
 */
