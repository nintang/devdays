import { z } from "zod"

// Base action properties
export const ActionStatus = z.enum(["pending", "in_progress", "completed", "error"])
export type ActionStatus = z.infer<typeof ActionStatus>

export const ActionType = z.enum([
  "location_list",
  "question",
  "chart",
  "statistic",
  "map_layer"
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

export interface StatisticAction extends ActionBase {
  type: "statistic"
  title: string
  metrics: StatisticMetric[]
  description?: string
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

// Union type for all actions
export type Action =
  | LocationListAction
  | QuestionAction
  | ChartAction
  | StatisticAction
  | MapLayerAction

