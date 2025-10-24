/**
 * viz_intent.ts
 * 
 * Parse natural language queries into structured VizIntent using OpenAI.
 * Handles follow-up commands like "change to heat map" by merging with previous state.
 */

import OpenAI from "openai";
import { VizIntent, VizState, mergeIntent } from "./viz_state";

/**
 * Parse natural language query into VizIntent
 */
export async function parseIntent(
  query: string,
  prevState?: VizState
): Promise<VizIntent> {
  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
  
  // Check for simple follow-up commands first
  const followUp = detectSimpleFollowUp(query, prevState);
  if (followUp) {
    return followUp;
  }
  
  // Build context-aware prompt
  const prompt = buildParsePrompt(query, prevState);
  
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are a visualization intent parser. Extract structured visualization requests from natural language.
Return JSON with this schema:
{
  "task": "visualize" | "trend" | "foresight",
  "chartType": "bar" | "line" | "heatmap" | "map" (optional),
  "metric": "emissions_t",
  "gas": "CO2" (optional),
  "grain": "year" | "month" | "day" (optional),
  "groupBy": "state" | "parish" | "facility" | "org" | "source_type" (optional),
  "filters": {
    "state": string,
    "parish": string,
    "facility_code": string,
    "org_name": string,
    "year": number | {from: number, to: number},
    "month": number | {from: number, to: number},
    "source_type": string
  },
  "compareToReference": boolean,
  "noteLength": "short" | "brief",
  "policyText": string (for foresight tasks)
}

Only include fields that are explicitly mentioned or can be inferred.`,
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
    
    const parsed = JSON.parse(content);
    
    // Merge with previous intent if this is a follow-up
    const intent = mergeIntent(prevState?.lastIntent, parsed);
    
    // Ensure required fields
    intent.metric = "emissions_t";
    intent.gas = intent.gas || "CO2";
    
    return intent;
  } catch (error) {
    console.error("Error parsing intent:", error);
    
    // Fallback: simple keyword matching
    return fallbackParsing(query, prevState);
  }
}

/**
 * Detect simple follow-up commands that don't need LLM
 */
function detectSimpleFollowUp(query: string, prevState?: VizState): VizIntent | null {
  if (!prevState?.lastIntent) {
    return null;
  }
  
  const lower = query.toLowerCase().trim();
  
  // "change to [chart type]"
  const chartTypeMatch = lower.match(/change to (bar|line|heatmap|map)/);
  if (chartTypeMatch) {
    return mergeIntent(prevState.lastIntent, {
      chartType: chartTypeMatch[1] as any,
    });
  }
  
  // "show as [chart type]"
  const showAsMatch = lower.match(/show as (bar|line|heatmap|map)/);
  if (showAsMatch) {
    return mergeIntent(prevState.lastIntent, {
      chartType: showAsMatch[1] as any,
    });
  }
  
  // "switch to [chart type]"
  const switchToMatch = lower.match(/switch to (bar|line|heatmap|map)/);
  if (switchToMatch) {
    return mergeIntent(prevState.lastIntent, {
      chartType: switchToMatch[1] as any,
    });
  }
  
  return null;
}

/**
 * Build a context-aware parsing prompt
 */
function buildParsePrompt(query: string, prevState?: VizState): string {
  let prompt = `Parse this visualization request:\n\n"${query}"\n\n`;
  
  if (prevState?.lastIntent) {
    prompt += `Previous context:\n`;
    prompt += `- Task: ${prevState.lastIntent.task}\n`;
    prompt += `- Chart type: ${prevState.lastIntent.chartType || "none"}\n`;
    prompt += `- Filters: ${JSON.stringify(prevState.lastIntent.filters)}\n`;
    prompt += `- Group by: ${prevState.lastIntent.groupBy || "none"}\n\n`;
    prompt += `If the new query is a modification (e.g., "change to heat map", "add parish filter"), `;
    prompt += `indicate ONLY the changed fields. Otherwise, extract a complete new intent.\n\n`;
  }
  
  prompt += `Common patterns:\n`;
  prompt += `- "visualize CO2 in February for Louisiana" → task=visualize, filters={month:2, state:"Louisiana"}\n`;
  prompt += `- "change to heat map" → chartType="heatmap" (keep other fields from context)\n`;
  prompt += `- "show trend for BAYOU-PLANT 2023-2025" → task=trend, filters={facility_code:"BAYOU-PLANT", year:{from:2023, to:2025}}\n`;
  prompt += `- "ban routine flaring in 2026" → task=foresight, policyText="ban routine flaring in 2026"\n\n`;
  
  prompt += `Return ONLY valid JSON, no other text.`;
  
  return prompt;
}

/**
 * Fallback: simple keyword-based parsing
 */
function fallbackParsing(query: string, prevState?: VizState): VizIntent {
  const lower = query.toLowerCase();
  
  // Detect task
  let task: "visualize" | "trend" | "foresight" = "visualize";
  if (lower.includes("trend") || lower.includes("time series") || lower.includes("over time")) {
    task = "trend";
  } else if (lower.includes("policy") || lower.includes("scenario") || lower.includes("foresight") || lower.includes("ban") || lower.includes("require")) {
    task = "foresight";
  }
  
  // Detect chart type
  let chartType: "bar" | "line" | "heatmap" | "map" | undefined;
  if (lower.includes("bar")) chartType = "bar";
  if (lower.includes("line")) chartType = "line";
  if (lower.includes("heatmap") || lower.includes("heat map")) chartType = "heatmap";
  if (lower.includes("map")) chartType = "map";
  
  // Detect filters
  const filters: any = {};
  
  // State
  const stateMatch = lower.match(/louisiana/i);
  if (stateMatch) filters.state = "Louisiana";
  
  // Parish
  const parishMatch = lower.match(/(east baton rouge|calcasieu|orleans)/i);
  if (parishMatch) filters.parish = parishMatch[1];
  
  // Facility
  const facilityMatch = lower.match(/(acme-la-01|bayou-plant)/i);
  if (facilityMatch) filters.facility_code = facilityMatch[1].toUpperCase();
  
  // Month
  const monthNames = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
  for (let i = 0; i < monthNames.length; i++) {
    if (lower.includes(monthNames[i])) {
      filters.month = i + 1;
      break;
    }
  }
  
  // Year
  const yearMatch = lower.match(/\b(20\d{2})\b/);
  if (yearMatch) {
    filters.year = parseInt(yearMatch[1]);
  }
  
  // Year range
  const yearRangeMatch = lower.match(/\b(20\d{2})\s*(?:-|to)\s*(20\d{2})\b/);
  if (yearRangeMatch) {
    filters.year = {
      from: parseInt(yearRangeMatch[1]),
      to: parseInt(yearRangeMatch[2]),
    };
  }
  
  // Source type
  if (lower.includes("point")) filters.source_type = "Point";
  if (lower.includes("fugitive")) filters.source_type = "Fugitive";
  if (lower.includes("flared") || lower.includes("flaring")) filters.source_type = "Flared";
  
  // Merge with previous if exists
  const intent = mergeIntent(prevState?.lastIntent, {
    task,
    chartType,
    metric: "emissions_t",
    gas: "CO2",
    filters,
    policyText: task === "foresight" ? query : undefined,
  });
  
  return intent;
}

/**
 * Validate and clean intent
 */
export function validateIntent(intent: VizIntent): VizIntent {
  // Ensure required fields
  if (!intent.metric) {
    intent.metric = "emissions_t";
  }
  
  if (!intent.gas) {
    intent.gas = "CO2";
  }
  
  if (!intent.filters) {
    intent.filters = {};
  }
  
  // Validate chart type for task
  if (intent.task === "trend" && !intent.chartType) {
    intent.chartType = "line";
  }
  
  if (intent.task === "foresight") {
    intent.chartType = "line"; // Scenarios always use line charts
  }
  
  return intent;
}

/**
 * Example usage:
 * 
 * // First query
 * const intent1 = await parseIntent("visualize CO2 emissions in February for Louisiana");
 * // Returns: {task: "visualize", filters: {month: 2, state: "Louisiana"}, ...}
 * 
 * // Follow-up query
 * const state = { lastIntent: intent1 };
 * const intent2 = await parseIntent("change to heat map", state);
 * // Returns: same filters, but chartType: "heatmap"
 */
