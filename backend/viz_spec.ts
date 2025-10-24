/**
 * viz_spec.ts
 * 
 * Chart specification builders.
 * Returns Vega-Lite / ECharts-like JSON configs that a frontend can render.
 */

import { Row } from "./viz_data";

/**
 * Build a bar chart specification (Vega-Lite style)
 */
export function toBarSpec(
  rows: Row[],
  options: {
    x: string; // field name for x-axis
    y: string; // field name for y-axis
    seriesKey?: string; // optional series grouping
    title?: string;
  }
): object {
  const { x, y, seriesKey, title } = options;
  
  // Prepare data
  const data = rows.map(row => ({
    [x]: row[x as keyof Row] || "Unknown",
    [y]: row[y as keyof Row],
    ...(seriesKey ? { [seriesKey]: row[seriesKey as keyof Row] } : {}),
  }));
  
  // Vega-Lite spec
  const spec = {
    $schema: "https://vega.github.io/schema/vega-lite/v5.json",
    description: title || "Bar chart of emissions",
    data: { values: data },
    mark: { type: "bar", tooltip: true },
    encoding: {
      x: {
        field: x,
        type: seriesKey ? "nominal" : "ordinal",
        axis: { labelAngle: -45, title: formatLabel(x) },
      },
      y: {
        field: y,
        type: "quantitative",
        axis: { title: formatLabel(y) },
      },
      ...(seriesKey
        ? {
            color: {
              field: seriesKey,
              type: "nominal",
              legend: { title: formatLabel(seriesKey) },
            },
            xOffset: { field: seriesKey },
          }
        : {}),
    },
    width: 600,
    height: 400,
  };
  
  return spec;
}

/**
 * Build a line chart specification (Vega-Lite style)
 */
export function toLineSpec(
  rows: Row[],
  options: {
    x?: string; // defaults to "date"
    y?: string; // defaults to "value_t"
    seriesKey?: string; // optional series grouping
    title?: string;
  }
): object {
  const { x = "date", y = "value_t", seriesKey, title } = options;
  
  // Prepare data
  const data = rows.map(row => ({
    [x]: row[x as keyof Row],
    [y]: row[y as keyof Row],
    ...(seriesKey ? { [seriesKey]: row[seriesKey as keyof Row] } : {}),
  }));
  
  // Vega-Lite spec
  const spec = {
    $schema: "https://vega.github.io/schema/vega-lite/v5.json",
    description: title || "Line chart of emissions over time",
    data: { values: data },
    mark: { type: "line", point: true, tooltip: true },
    encoding: {
      x: {
        field: x,
        type: "temporal",
        axis: { title: formatLabel(x) },
      },
      y: {
        field: y,
        type: "quantitative",
        axis: { title: formatLabel(y) },
      },
      ...(seriesKey
        ? {
            color: {
              field: seriesKey,
              type: "nominal",
              legend: { title: formatLabel(seriesKey) },
            },
          }
        : {}),
    },
    width: 600,
    height: 400,
  };
  
  return spec;
}

/**
 * Build a heatmap specification (Vega-Lite style)
 */
export function toHeatmapSpec(
  heatmapData: {
    xValues: string[];
    yValues: string[];
    matrix: number[][];
  },
  options?: {
    xLabel?: string;
    yLabel?: string;
    title?: string;
  }
): object {
  const { xValues, yValues, matrix } = heatmapData;
  const { xLabel = "X", yLabel = "Y", title = "Heatmap" } = options || {};
  
  // Flatten matrix to [x, y, value] format
  const data: Array<{ x: string; y: string; value: number }> = [];
  
  for (let yi = 0; yi < yValues.length; yi++) {
    for (let xi = 0; xi < xValues.length; xi++) {
      data.push({
        x: xValues[xi],
        y: yValues[yi],
        value: matrix[yi][xi],
      });
    }
  }
  
  // Vega-Lite spec
  const spec = {
    $schema: "https://vega.github.io/schema/vega-lite/v5.json",
    description: title,
    data: { values: data },
    mark: { type: "rect", tooltip: true },
    encoding: {
      x: {
        field: "x",
        type: "ordinal",
        axis: { title: xLabel },
      },
      y: {
        field: "y",
        type: "ordinal",
        axis: { title: yLabel },
      },
      color: {
        field: "value",
        type: "quantitative",
        scale: { scheme: "redyellowgreen", reverse: true },
        legend: { title: "Emissions (tonnes)" },
      },
    },
    width: 600,
    height: 400,
  };
  
  return spec;
}

/**
 * Build a map specification (simple bubble map with lat/lon)
 */
export function toMapSpec(
  rows: Row[],
  options?: {
    title?: string;
    sizeField?: string; // defaults to "value_t"
    colorField?: string; // optional categorical coloring
  }
): object {
  const { title = "Emissions Map", sizeField = "value_t", colorField } = options || {};
  
  // Prepare data with geographic coordinates
  const data = rows
    .filter(row => row.lat && row.lon)
    .map(row => ({
      latitude: row.lat,
      longitude: row.lon,
      size: row[sizeField as keyof Row] || 0,
      facility: row.facility_code || "Unknown",
      value: row.value_t,
      ...(colorField ? { color: row[colorField as keyof Row] } : {}),
    }));
  
  // Vega-Lite map spec with bubble overlay
  const spec = {
    $schema: "https://vega.github.io/schema/vega-lite/v5.json",
    description: title,
    width: 800,
    height: 600,
    layer: [
      {
        // Base map layer
        data: {
          url: "https://raw.githubusercontent.com/vega/vega-datasets/master/data/us-10m.json",
          format: { type: "topojson", feature: "states" },
        },
        mark: { type: "geoshape", fill: "lightgray", stroke: "white" },
        projection: { type: "albersUsa" },
      },
      {
        // Bubble layer
        data: { values: data },
        mark: { type: "circle", tooltip: true },
        encoding: {
          longitude: { field: "longitude", type: "quantitative" },
          latitude: { field: "latitude", type: "quantitative" },
          size: {
            field: "size",
            type: "quantitative",
            scale: { range: [50, 1000] },
            legend: { title: "Emissions (tonnes)" },
          },
          color: colorField
            ? {
                field: "color",
                type: "nominal",
                legend: { title: formatLabel(colorField) },
              }
            : { value: "red" },
          opacity: { value: 0.6 },
        },
      },
    ],
  };
  
  return spec;
}

/**
 * Format field names into human-readable labels
 */
function formatLabel(field: string): string {
  const labels: Record<string, string> = {
    value_t: "Emissions (metric tonnes)",
    facility_code: "Facility",
    org_name: "Organization",
    source_type: "Source Type",
    parish: "Parish",
    state: "State",
    date: "Date",
    month: "Month",
    year: "Year",
  };
  
  return labels[field] || field.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

/**
 * Example usage:
 * 
 * const barSpec = toBarSpec(rows, {x: "facility_code", y: "value_t", title: "Emissions by Facility"});
 * const lineSpec = toLineSpec(rows, {x: "date", y: "value_t", seriesKey: "facility_code"});
 * const heatmapSpec = toHeatmapSpec(heatmapData, {xLabel: "Month", yLabel: "Facility"});
 * const mapSpec = toMapSpec(rows, {title: "Louisiana Emissions Map"});
 */
