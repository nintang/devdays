/**
 * foresight.ts
 * 
 * Policy intervention modeling with scenario generation.
 * Converts policy text to levers, applies them with varying adherence,
 * and generates up to 3 scenarios with chart specs and notes.
 */

import OpenAI from "openai";
import * as fs from "fs";
import * as path from "path";
import { VizIntent } from "./viz_state";
import { Row, loadRows, filterRows, aggregate } from "./viz_data";
import { toLineSpec } from "./viz_spec";
import { makeShortNote } from "./notes";

/**
 * A simple policy "lever" we can act on with rules
 */
export interface PolicyLever {
  target: "source_type" | "scope" | "sector";
  match: string; // e.g., "Flared"
  effect: { type: "reduction_pct"; value: number }; // 0..1 fraction
  startYear?: number;
}

/**
 * Scenarios we generate (max 3)
 */
export interface Scenario {
  name: "Optimistic" | "Central" | "Conservative";
  assumptions: PolicyLever[];
  series: Array<{ date: string; value_t: number }>; // aggregated time series
  chartSpec: object; // line spec JSON
  note: string; // 1–3 sentence explanation
}

/**
 * Main entry point: convert policy text to scenarios
 */
export async function makeScenarios(
  policyText: string,
  baseIntent: VizIntent
): Promise<{
  policy: string;
  scenarios: Scenario[];
  baselineTotal: number;
}> {
  // Step 1: Parse policy into levers
  const levers = await policyToLevers(policyText);
  
  if (levers.length === 0) {
    throw new Error("Could not extract policy levers from text");
  }
  
  // Step 2: Load baseline data
  const allRows = loadRows();
  const baseRows = filterRows(allRows, baseIntent);
  
  if (baseRows.length === 0) {
    throw new Error("No baseline data found for the specified filters");
  }
  
  // Step 3: Generate scenarios with different adherence levels
  const scenarios: Scenario[] = [];
  
  const adherenceLevels: Array<{
    name: "Optimistic" | "Central" | "Conservative";
    adherence: number;
  }> = [
    { name: "Optimistic", adherence: 1.0 }, // 100% adherence
    { name: "Central", adherence: 0.6 }, // 60% adherence
    { name: "Conservative", adherence: 0.3 }, // 30% adherence
  ];
  
  for (const { name, adherence } of adherenceLevels) {
    // Apply levers with this adherence level
    const projectedRows = applyLevers(baseRows, levers, adherence);
    
    // Aggregate to annual time series
    const timeseries = aggregate(projectedRows, {
      grain: "year",
      groupBy: undefined,
      metric: "emissions_t",
    });
    
    // Convert to simple series for charting
    const series = timeseries.map(row => ({
      date: String(row.year),
      value_t: row.value_t,
    }));
    
    // Generate chart spec
    const chartSpec = toLineSpec(timeseries, {
      x: "year",
      y: "value_t",
      title: `${name} Scenario - Emissions Projection`,
    });
    
    // Generate note
    const note = await makeShortNote(series, {
      policy: policyText,
      scenarioName: name,
      region: baseIntent.filters.state,
    });
    
    scenarios.push({
      name,
      assumptions: levers.map(lever => ({
        ...lever,
        effect: {
          ...lever.effect,
          value: lever.effect.value * adherence, // Scale by adherence
        },
      })),
      series,
      chartSpec,
      note,
    });
  }
  
  // Calculate baseline total
  const baselineTotal = baseRows.reduce((sum, row) => sum + row.value_t, 0);
  
  return {
    policy: policyText,
    scenarios,
    baselineTotal,
  };
}

/**
 * Parse policy text into structured levers using OpenAI
 */
async function policyToLevers(policyText: string): Promise<PolicyLever[]> {
  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
  
  // Load policy lever catalog for examples
  const catalogPath = path.join(process.cwd(), "data", "policy_lever_catalog.json");
  const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf-8"));
  
  const prompt = `Extract structured policy levers from this policy text:

"${policyText}"

Examples of policy levers:
${JSON.stringify(catalog.examples, null, 2)}

Extract all relevant levers as a JSON array. Each lever should have:
- target: "source_type" | "scope" | "sector"
- match: string (what to match, e.g., "Flared", "Fugitive", "Point")
- effect: {type: "reduction_pct", value: number 0-1}
- startYear: number (when policy takes effect)

Return ONLY valid JSON array, no other text.`;
  
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You extract structured policy levers from text. Return only JSON.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.2,
      response_format: { type: "json_object" },
    });
    
    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from OpenAI");
    }
    
    // Parse response - OpenAI may wrap in {"levers": [...]}
    const parsed = JSON.parse(content);
    const levers = parsed.levers || parsed;
    
    if (!Array.isArray(levers)) {
      throw new Error("Response is not an array");
    }
    
    return levers as PolicyLever[];
  } catch (error) {
    console.error("Error parsing policy levers:", error);
    
    // Fallback: simple pattern matching
    return fallbackPolicyParsing(policyText, catalog);
  }
}

/**
 * Fallback: simple keyword-based policy parsing
 */
function fallbackPolicyParsing(policyText: string, catalog: any): PolicyLever[] {
  const levers: PolicyLever[] = [];
  const lowerText = policyText.toLowerCase();
  
  for (const example of catalog.examples) {
    if (lowerText.includes(example.pattern.toLowerCase())) {
      levers.push(example.lever);
    }
  }
  
  return levers;
}

/**
 * Apply policy levers to baseline data with specified adherence
 */
function applyLevers(
  baseRows: Row[],
  levers: PolicyLever[],
  adherence: number
): Row[] {
  // Clone rows for projection
  const projectedRows: Row[] = baseRows.map(row => ({ ...row }));
  
  for (const lever of levers) {
    for (const row of projectedRows) {
      // Check if lever applies to this row
      const applies = checkLeverApplies(row, lever);
      
      if (applies) {
        // Apply reduction
        const reduction = lever.effect.value * adherence;
        row.value_t = row.value_t * (1 - reduction);
      }
    }
  }
  
  return projectedRows;
}

/**
 * Check if a policy lever applies to a specific row
 */
function checkLeverApplies(row: Row, lever: PolicyLever): boolean {
  // Check year threshold
  if (lever.startYear && row.year < lever.startYear) {
    return false;
  }
  
  // Check target match
  if (lever.target === "source_type") {
    return row.source_type?.toLowerCase() === lever.match.toLowerCase();
  }
  
  if (lever.target === "scope") {
    // For MVP, scope might map to source_type
    return row.source_type?.toLowerCase() === lever.match.toLowerCase();
  }
  
  // Add more target types as needed
  
  return false;
}

/**
 * Project baseline data into future years (simple growth model)
 */
export function projectFutureYears(
  baseRows: Row[],
  targetYear: number,
  growthRate: number = 0.02 // 2% annual growth default
): Row[] {
  const projected: Row[] = [...baseRows];
  
  // Find max year in baseline
  const maxYear = Math.max(...baseRows.map(r => r.year));
  
  if (targetYear <= maxYear) {
    return projected; // Already have data
  }
  
  // Project forward
  for (let year = maxYear + 1; year <= targetYear; year++) {
    for (const baseRow of baseRows.filter(r => r.year === maxYear)) {
      const yearsAhead = year - maxYear;
      const growthFactor = Math.pow(1 + growthRate, yearsAhead);
      
      projected.push({
        ...baseRow,
        year,
        date: `${year}-${String(baseRow.month || 1).padStart(2, "0")}-01`,
        value_t: baseRow.value_t * growthFactor,
      });
    }
  }
  
  return projected;
}

/**
 * Example usage:
 * 
 * const policyText = "Ban routine flaring statewide starting 2026; require LDAR quarterly for fugitive methane";
 * 
 * const intent: VizIntent = {
 *   task: "foresight",
 *   metric: "emissions_t",
 *   gas: "CO2",
 *   filters: { state: "Louisiana" },
 * };
 * 
 * const result = await makeScenarios(policyText, intent);
 * // Returns: { policy, scenarios: [Optimistic, Central, Conservative], baselineTotal }
 */
