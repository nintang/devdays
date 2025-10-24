/**
 * notes.ts
 * 
 * Generate short, neutral notes using OpenAI to explain trends and scenarios.
 * Always 1–3 sentences, conservative language, no certainty claims.
 */

import OpenAI from "openai";

/**
 * Generate a short note explaining a time series trend
 */
export async function makeShortNote(
  timeseries: Array<{ date: string; value_t: number }>,
  context: {
    region?: string;
    facility?: string;
    gas?: string;
    window?: string;
    policy?: string;
    scenarioName?: string;
  }
): Promise<string> {
  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
  
  // Calculate basic stats for context
  const values = timeseries.map(t => t.value_t);
  const first = values[0];
  const last = values[values.length - 1];
  const max = Math.max(...values);
  const min = Math.min(...values);
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  const change = last - first;
  const changePct = ((change / first) * 100).toFixed(1);
  
  // Build prompt
  let prompt = `You are an emissions data analyst. Write a SHORT, NEUTRAL note (1-3 sentences max) describing this emissions time series:\n\n`;
  
  prompt += `Data: ${timeseries.length} time points\n`;
  prompt += `First value: ${first.toFixed(1)} tonnes\n`;
  prompt += `Last value: ${last.toFixed(1)} tonnes\n`;
  prompt += `Change: ${change > 0 ? "+" : ""}${changePct}%\n`;
  prompt += `Range: ${min.toFixed(1)} to ${max.toFixed(1)} tonnes\n`;
  prompt += `Average: ${avg.toFixed(1)} tonnes\n\n`;
  
  if (context.region) {
    prompt += `Region: ${context.region}\n`;
  }
  
  if (context.facility) {
    prompt += `Facility: ${context.facility}\n`;
  }
  
  if (context.gas) {
    prompt += `Gas: ${context.gas}\n`;
  }
  
  if (context.window) {
    prompt += `Time window: ${context.window}\n`;
  }
  
  if (context.policy) {
    prompt += `\nPolicy intervention: ${context.policy}\n`;
  }
  
  if (context.scenarioName) {
    prompt += `Scenario: ${context.scenarioName}\n`;
  }
  
  prompt += `\nRules:
- Use CONSERVATIVE language: "likely", "may", "appears", "suggests"
- Never claim certainty
- Mention direction (↑/↓), magnitude (% or absolute), and any notable patterns (spikes, dips, seasonality)
- For scenarios, mention key drivers/levers
- Be concise: 1-3 sentences ONLY
- Use neutral, professional tone

Note:`;
  
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are a neutral emissions data analyst. Write brief, conservative insights.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.3, // Low temperature for consistency
      max_tokens: 150, // Force brevity
    });
    
    const note = response.choices[0]?.message?.content?.trim() || "No trend detected.";
    
    // Ensure it's not too long
    const sentences = note.split(/[.!?]+/).filter(s => s.trim());
    if (sentences.length > 3) {
      return sentences.slice(0, 3).join(". ") + ".";
    }
    
    return note;
  } catch (error) {
    console.error("Error generating note:", error);
    
    // Fallback: simple rule-based note
    if (change > 0) {
      return `Emissions increased by ${changePct}% over the period, rising from ${first.toFixed(1)} to ${last.toFixed(1)} tonnes.`;
    } else if (change < 0) {
      return `Emissions decreased by ${Math.abs(parseFloat(changePct))}% over the period, falling from ${first.toFixed(1)} to ${last.toFixed(1)} tonnes.`;
    } else {
      return `Emissions remained relatively stable over the period, averaging ${avg.toFixed(1)} tonnes.`;
    }
  }
}

/**
 * Generate a comparative note for multiple series
 */
export async function makeComparativeNote(
  scenarios: Array<{
    name: string;
    timeseries: Array<{ date: string; value_t: number }>;
  }>,
  context: {
    policy?: string;
    region?: string;
  }
): Promise<string> {
  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
  
  // Calculate stats for each scenario
  const stats = scenarios.map(scenario => {
    const values = scenario.timeseries.map(t => t.value_t);
    const first = values[0];
    const last = values[values.length - 1];
    const change = last - first;
    const changePct = ((change / first) * 100).toFixed(1);
    
    return {
      name: scenario.name,
      first: first.toFixed(1),
      last: last.toFixed(1),
      changePct,
    };
  });
  
  // Build prompt
  let prompt = `Compare these emission scenarios (1-3 sentences):\n\n`;
  
  for (const stat of stats) {
    prompt += `${stat.name}: ${stat.first} → ${stat.last} tonnes (${stat.changePct}%)\n`;
  }
  
  if (context.policy) {
    prompt += `\nPolicy: ${context.policy}\n`;
  }
  
  if (context.region) {
    prompt += `Region: ${context.region}\n`;
  }
  
  prompt += `\nWrite a brief comparison highlighting key differences. Use conservative language.`;
  
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are a neutral analyst comparing emission scenarios.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.3,
      max_tokens: 150,
    });
    
    return response.choices[0]?.message?.content?.trim() || "Scenarios show varying outcomes.";
  } catch (error) {
    console.error("Error generating comparative note:", error);
    return `The ${scenarios.length} scenarios show different emission trajectories based on policy adherence levels.`;
  }
}

/**
 * Example usage:
 * 
 * const note = await makeShortNote(
 *   [{date: "2024-01", value_t: 100}, {date: "2024-02", value_t: 80}],
 *   {region: "Louisiana", gas: "CO2", window: "2024"}
 * );
 * // "Emissions decreased by 20% from January to February, falling from 100.0 to 80.0 tonnes."
 */
