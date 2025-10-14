import { z } from "zod"

// Base action properties
export const ActionStatus = z.enum(["pending", "in_progress", "completed", "error"])
export type ActionStatus = z.infer<typeof ActionStatus>

export const ActionType = z.enum([
  "location_list",
  "question",
  "chart",
  "statistic",
  "map_layer",
  "facility_summary"
])
export type ActionType = z.infer<typeof ActionType>

// Base action interface
export interface ActionBase {
  id: string
  type: ActionType
  timestamp: number
  status: ActionStatus
  query: string
  error?: string
}

// Location data point
export interface LocationPoint {
  id: string | number
  name: string
  coordinates: [number, number] // [lng, lat]
  emissions?: number
  sector?: string
  properties?: Record<string, any>
  color?: string  // For sector-based color coding
}

// Location list action - for lists of places
export interface LocationListAction extends ActionBase {
  type: "location_list"
  title: string
  locations: LocationPoint[]
  total: number
}

// Question action - Q&A format
export interface QuestionAction extends ActionBase {
  type: "question"
  question: string
  answer: string
}

// Chart types
export const ChartType = z.enum(["bar", "line", "area", "pie"])
export type ChartType = z.infer<typeof ChartType>

export interface ChartDataPoint {
  label: string
  value: number
  category?: string
  [key: string]: any
}

// Chart action - for data visualizations
export interface ChartAction extends ActionBase {
  type: "chart"
  title: string
  chartType: ChartType
  data: ChartDataPoint[]
  xAxisLabel?: string
  yAxisLabel?: string
  description?: string
}

// Statistic action - for key metrics
export interface StatisticMetric {
  label: string
  value: string | number
  unit?: string
  change?: number // percentage change
  trend?: "up" | "down" | "stable"
}

export interface BreakdownItem {
  Sector: string
  Emissions: number
  AssetCount: number
}

export interface StatisticAction extends ActionBase {
  type: "statistic"
  title: string
  metrics: StatisticMetric[]
  description?: string
  breakdown?: BreakdownItem[]
  locations?: LocationPoint[]  // For plotting on map
  sectorColors?: Record<string, string>  // For legend
}

// Map layer action - for heatmaps and overlays
export interface MapLayerAction extends ActionBase {
  type: "map_layer"
  title: string
  layerType: "heatmap" | "choropleth" | "geojson"
  layerId: string
  visible: boolean
  data: any // GeoJSON or layer-specific data
  description?: string
}

// Facility summary action - for detailed facility research
export interface FacilitySummaryAction extends ActionBase {
  type: "facility_summary"
  facilityName: string
  location?: LocationPoint
  summary: string
  sources?: Array<{
    title: string
    url: string
    snippet?: string
  }>
  keyFacts?: string[]
}

// Union type for all actions
export type Action =
  | LocationListAction
  | QuestionAction
  | ChartAction
  | StatisticAction
  | MapLayerAction
  | FacilitySummaryAction

