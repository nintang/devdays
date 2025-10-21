import {
  SearchTopPollutedPlacesTool,
  GetEmissionsDataTool,
  CompareRegionsTool,
  SearchAssetsByTypeTool,
  GetClimateTimeSeriesDataTool,
} from "./climate-trace"

/**
 * Export all Climate TRACE tools as an array
 * This can be directly passed to LangChain agents
 */
export const climateTools = [
  new SearchTopPollutedPlacesTool(),
  new GetEmissionsDataTool(),
  new CompareRegionsTool(),
  new SearchAssetsByTypeTool(),
  new GetClimateTimeSeriesDataTool(),
]

/**
 * Export individual tool classes
 */
export {
  SearchTopPollutedPlacesTool,
  GetEmissionsDataTool,
  CompareRegionsTool,
  SearchAssetsByTypeTool,
  GetClimateTimeSeriesDataTool,
}

