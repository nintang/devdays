/**
 * viz_example.ts
 * 
 * Example usage and testing of the visualization backend.
 * Run this to see the system in action (pseudocode style).
 */

import { processQuery } from "./viz_orchestrator";

/**
 * Example 1: Basic Visualization
 */
async function example1_BasicVisualization() {
  console.log("\n=== Example 1: Basic Visualization ===\n");
  
  const sessionId = "example-session-1";
  
  const result = await processQuery(
    "visualize CO2 emissions in February for Louisiana",
    sessionId
  );
  
  console.log("Query:", "visualize CO2 emissions in February for Louisiana");
  console.log("Result type:", result.type);
  console.log("Chart spec:", JSON.stringify(result.spec, null, 2));
  console.log("Sample data (first 3 rows):", result.dataset_sample?.slice(0, 3));
  
  return result;
}

/**
 * Example 2: Follow-up Command (Stateful)
 */
async function example2_FollowUp() {
  console.log("\n=== Example 2: Follow-up Command ===\n");
  
  const sessionId = "example-session-2";
  
  // First query
  const result1 = await processQuery(
    "visualize CO2 emissions in February for Louisiana",
    sessionId
  );
  console.log("Query 1:", "visualize CO2 emissions in February for Louisiana");
  console.log("Result 1 type:", result1.type);
  
  // Follow-up - change chart type only
  const result2 = await processQuery(
    "change to heat map",
    sessionId
  );
  console.log("\nQuery 2:", "change to heat map");
  console.log("Result 2 type:", result2.type);
  console.log("Note: Same filters, different chart type");
  
  return { result1, result2 };
}

/**
 * Example 3: Trend Analysis with Note
 */
async function example3_TrendAnalysis() {
  console.log("\n=== Example 3: Trend Analysis ===\n");
  
  const sessionId = "example-session-3";
  
  const result = await processQuery(
    "show trend for BAYOU-PLANT 2023-2025 with short note",
    sessionId
  );
  
  console.log("Query:", "show trend for BAYOU-PLANT 2023-2025 with short note");
  console.log("Result type:", result.type);
  console.log("Note:", result.note);
  console.log("Metadata:", result.metadata);
  console.log("Chart spec (summary):", {
    schema: (result.spec as any)?.$schema,
    mark: (result.spec as any)?.mark,
  });
  
  return result;
}

/**
 * Example 4: Policy Scenario Modeling (Foresight)
 */
async function example4_Foresight() {
  console.log("\n=== Example 4: Policy Scenario Modeling ===\n");
  
  const sessionId = "example-session-4";
  
  const result = await processQuery(
    "ban routine flaring statewide starting 2026; require quarterly LDAR for fugitive methane",
    sessionId
  );
  
  console.log("Query:", "ban routine flaring statewide starting 2026; require quarterly LDAR for fugitive methane");
  console.log("Result type:", result.type);
  console.log("Policy:", result.policy);
  console.log("\nScenarios:");
  
  result.scenarios?.forEach((scenario: any, i: number) => {
    console.log(`\n${i + 1}. ${scenario.name}`);
    console.log("   Assumptions:", scenario.assumptions.length, "lever(s)");
    console.log("   Note:", scenario.note);
    console.log("   Chart:", scenario.spec ? "✓" : "✗");
  });
  
  return result;
}

/**
 * Example 5: Multi-Turn Conversation
 */
async function example5_MultiTurn() {
  console.log("\n=== Example 5: Multi-Turn Conversation ===\n");
  
  const sessionId = "example-session-5";
  
  // Turn 1: Initial visualization
  const turn1 = await processQuery(
    "visualize CO2 emissions for Louisiana",
    sessionId
  );
  console.log("Turn 1:", "visualize CO2 emissions for Louisiana");
  console.log("  → Type:", turn1.type);
  
  // Turn 2: Change chart type
  const turn2 = await processQuery(
    "change to line chart",
    sessionId
  );
  console.log("\nTurn 2:", "change to line chart");
  console.log("  → Type:", turn2.type);
  
  // Turn 3: Add filter
  const turn3 = await processQuery(
    "filter to February only",
    sessionId
  );
  console.log("\nTurn 3:", "filter to February only");
  console.log("  → Type:", turn3.type);
  console.log("  → Data points:", turn3.dataset_sample?.length);
  
  // Turn 4: Show trend with note
  const turn4 = await processQuery(
    "show trend with note",
    sessionId
  );
  console.log("\nTurn 4:", "show trend with note");
  console.log("  → Type:", turn4.type);
  console.log("  → Note:", turn4.note);
  
  return { turn1, turn2, turn3, turn4 };
}

/**
 * Example 6: Map Visualization
 */
async function example6_MapVisualization() {
  console.log("\n=== Example 6: Map Visualization ===\n");
  
  const sessionId = "example-session-6";
  
  const result = await processQuery(
    "map CO2 emissions by facility in Louisiana",
    sessionId
  );
  
  console.log("Query:", "map CO2 emissions by facility in Louisiana");
  console.log("Result type:", result.type);
  console.log("Has geographic data:", result.dataset_sample?.[0]?.lat ? "✓" : "✗");
  console.log("Sample facilities:", result.dataset_sample?.slice(0, 2).map((r: any) => r.facility_code));
  
  return result;
}

/**
 * Example 7: Grouped Bar Chart
 */
async function example7_GroupedBar() {
  console.log("\n=== Example 7: Grouped Bar Chart ===\n");
  
  const sessionId = "example-session-7";
  
  const result = await processQuery(
    "show CO2 emissions by source type for all Louisiana facilities",
    sessionId
  );
  
  console.log("Query:", "show CO2 emissions by source type for all Louisiana facilities");
  console.log("Result type:", result.type);
  console.log("Groups found:", new Set(result.dataset_sample?.map((r: any) => r.source_type)));
  
  return result;
}

/**
 * Example 8: Error Handling
 */
async function example8_ErrorHandling() {
  console.log("\n=== Example 8: Error Handling ===\n");
  
  const sessionId = "example-session-8";
  
  // Query with no matching data
  const result = await processQuery(
    "show emissions for Mars",
    sessionId
  );
  
  console.log("Query:", "show emissions for Mars");
  console.log("Has error:", result.error ? "✓" : "✗");
  console.log("Error message:", result.error);
  
  return result;
}

/**
 * Run all examples
 */
async function runAllExamples() {
  console.log("╔════════════════════════════════════════════════════════════╗");
  console.log("║  Smart Visualization & Foresight - Example Suite          ║");
  console.log("╚════════════════════════════════════════════════════════════╝");
  
  try {
    await example1_BasicVisualization();
    await example2_FollowUp();
    await example3_TrendAnalysis();
    await example4_Foresight();
    await example5_MultiTurn();
    await example6_MapVisualization();
    await example7_GroupedBar();
    await example8_ErrorHandling();
    
    console.log("\n╔════════════════════════════════════════════════════════════╗");
    console.log("║  All examples completed successfully! ✓                   ║");
    console.log("╚════════════════════════════════════════════════════════════╝\n");
  } catch (error) {
    console.error("\n❌ Error running examples:", error);
  }
}

/**
 * Individual test cases
 */
export const examples = {
  basicVisualization: example1_BasicVisualization,
  followUp: example2_FollowUp,
  trendAnalysis: example3_TrendAnalysis,
  foresight: example4_Foresight,
  multiTurn: example5_MultiTurn,
  mapVisualization: example6_MapVisualization,
  groupedBar: example7_GroupedBar,
  errorHandling: example8_ErrorHandling,
  runAll: runAllExamples,
};

// Run all examples if this file is executed directly
if (require.main === module) {
  runAllExamples();
}

/**
 * Expected outputs:
 * 
 * Example 1: Bar chart with facilities on X-axis, emissions on Y-axis
 * Example 2: Same data, but as heatmap (demonstrates stateful conversation)
 * Example 3: Line chart + note like "Emissions fell ~20% from Jan to Feb..."
 * Example 4: 3 scenarios with different adherence levels
 * Example 5: Progressive refinement through 4 turns
 * Example 6: Geographic bubble map
 * Example 7: Grouped/stacked bar by source type
 * Example 8: Graceful error handling
 */
