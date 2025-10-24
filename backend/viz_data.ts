/**
 * viz_data.ts
 * 
 * File-based data loading, filtering, and aggregation.
 * NO DATABASE - reads from CSV/JSONL files only.
 */

import * as fs from "fs";
import * as path from "path";
import { VizIntent } from "./viz_state";

/**
 * Normalized row structure for emissions data
 */
export interface Row {
  date: string; // ISO date or YYYY-MM
  year: number;
  month?: number;
  state: string; // "Louisiana"
  parish?: string;
  facility_code?: string;
  org_name?: string;
  pollutant: "CO2" | "CH4" | "N2O"; // MVP focuses on CO2
  value_t: number; // metric tonnes
  source_type?: string; // "Point", "Fugitive", "Flared"
  lat?: number;
  lon?: number; // for maps
}

/**
 * Load rows from CSV file (primary data source for MVP)
 */
export function loadRows(): Row[] {
  const csvPath = path.join(process.cwd(), "data", "emissions_monthly.csv");
  
  // Read CSV file
  const content = fs.readFileSync(csvPath, "utf-8");
  const lines = content.split("\n").filter(line => line.trim());
  
  // Skip header
  const dataLines = lines.slice(1);
  
  const rows: Row[] = [];
  
  for (const line of dataLines) {
    const parts = line.split(",");
    if (parts.length < 11) continue;
    
    rows.push({
      date: parts[0].trim(),
      year: parseInt(parts[1]),
      month: parseInt(parts[2]),
      state: parts[3].trim(),
      parish: parts[4].trim(),
      facility_code: parts[5].trim(),
      org_name: parts[6].trim(),
      pollutant: parts[7].trim() as "CO2",
      value_t: parseFloat(parts[8]),
      source_type: parts[9].trim(),
      lat: parseFloat(parts[10]),
      lon: parseFloat(parts[11]),
    });
  }
  
  return rows;
}

/**
 * Optionally load from JSONL (for future migration)
 */
export function loadRowsFromJSONL(): Row[] {
  const jsonlPath = path.join(process.cwd(), "data", "emissions.jsonl");
  
  if (!fs.existsSync(jsonlPath)) {
    return [];
  }
  
  const content = fs.readFileSync(jsonlPath, "utf-8");
  const lines = content.split("\n").filter(line => line.trim());
  
  const rows: Row[] = [];
  
  for (const line of lines) {
    try {
      const obj = JSON.parse(line);
      // Map JSONL structure to Row structure
      rows.push({
        date: obj.date || `${obj.year}-${String(obj.month).padStart(2, "0")}-01`,
        year: obj.year,
        month: obj.month,
        state: obj.state || obj.location?.state,
        parish: obj.parish || obj.location?.parish,
        facility_code: obj.facility_code || obj.facility?.code,
        org_name: obj.org_name || obj.organization?.name,
        pollutant: obj.pollutant || obj.gas || "CO2",
        value_t: obj.value_t || obj.emissions_tonnes || obj.value,
        source_type: obj.source_type || obj.scope,
        lat: obj.lat || obj.location?.lat,
        lon: obj.lon || obj.location?.lon,
      });
    } catch (err) {
      console.warn("Failed to parse JSONL line:", err);
    }
  }
  
  return rows;
}

/**
 * Filter rows based on VizIntent filters
 */
export function filterRows(rows: Row[], intent: VizIntent): Row[] {
  let filtered = rows;
  
  const { filters } = intent;
  
  // Filter by state
  if (filters.state) {
    filtered = filtered.filter(row => 
      row.state.toLowerCase() === filters.state!.toLowerCase()
    );
  }
  
  // Filter by parish
  if (filters.parish) {
    filtered = filtered.filter(row => 
      row.parish?.toLowerCase() === filters.parish!.toLowerCase()
    );
  }
  
  // Filter by facility
  if (filters.facility_code) {
    filtered = filtered.filter(row => 
      row.facility_code?.toLowerCase() === filters.facility_code!.toLowerCase()
    );
  }
  
  // Filter by organization
  if (filters.org_name) {
    filtered = filtered.filter(row => 
      row.org_name?.toLowerCase().includes(filters.org_name!.toLowerCase())
    );
  }
  
  // Filter by source type
  if (filters.source_type) {
    filtered = filtered.filter(row => 
      row.source_type?.toLowerCase() === filters.source_type!.toLowerCase()
    );
  }
  
  // Filter by year
  if (filters.year !== undefined) {
    if (typeof filters.year === "number") {
      filtered = filtered.filter(row => row.year === filters.year);
    } else {
      // Range: {from, to}
      const yearRange = filters.year as { from: number; to: number };
      filtered = filtered.filter(row => 
        row.year >= yearRange.from && row.year <= yearRange.to
      );
    }
  }
  
  // Filter by month
  if (filters.month !== undefined) {
    if (typeof filters.month === "number") {
      filtered = filtered.filter(row => row.month === filters.month);
    } else {
      // Range: {from, to}
      const monthRange = filters.month as { from: number; to: number };
      filtered = filtered.filter(row => 
        row.month && row.month >= monthRange.from && row.month <= monthRange.to
      );
    }
  }
  
  // Filter by gas (pollutant)
  if (intent.gas) {
    filtered = filtered.filter(row => 
      row.pollutant.toLowerCase() === intent.gas!.toLowerCase()
    );
  }
  
  return filtered;
}

/**
 * Aggregate rows by time grain and groupBy dimension
 */
export function aggregate(
  rows: Row[],
  options: {
    grain?: "year" | "month" | "day";
    groupBy?: "state" | "parish" | "facility" | "org" | "source_type";
    metric: "emissions_t";
  }
): Row[] {
  const { grain, groupBy, metric } = options;
  
  // Group key generator
  const makeKey = (row: Row): string => {
    const parts: string[] = [];
    
    // Add time dimension
    if (grain === "year") {
      parts.push(String(row.year));
    } else if (grain === "month") {
      parts.push(`${row.year}-${String(row.month).padStart(2, "0")}`);
    } else if (grain === "day") {
      parts.push(row.date);
    }
    
    // Add groupBy dimension
    if (groupBy === "state") {
      parts.push(row.state);
    } else if (groupBy === "parish") {
      parts.push(row.parish || "Unknown");
    } else if (groupBy === "facility") {
      parts.push(row.facility_code || "Unknown");
    } else if (groupBy === "org") {
      parts.push(row.org_name || "Unknown");
    } else if (groupBy === "source_type") {
      parts.push(row.source_type || "Unknown");
    }
    
    return parts.join("|");
  };
  
  // Aggregate
  const grouped = new Map<string, { row: Row; sum: number; count: number }>();
  
  for (const row of rows) {
    const key = makeKey(row);
    
    if (!grouped.has(key)) {
      grouped.set(key, { row: { ...row }, sum: 0, count: 0 });
    }
    
    const group = grouped.get(key)!;
    group.sum += row.value_t;
    group.count += 1;
  }
  
  // Convert back to rows
  const aggregated: Row[] = [];
  
  for (const [key, group] of grouped) {
    aggregated.push({
      ...group.row,
      value_t: group.sum,
    });
  }
  
  // Sort by date
  aggregated.sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    if (a.month && b.month) return a.month - b.month;
    return 0;
  });
  
  return aggregated;
}

/**
 * Normalize data for heatmap
 * Returns matrix suitable for heatmap chart libraries
 */
export function normalizeForHeatmap(
  rows: Row[],
  dimX: "month" | "facility" | "parish" | "source_type",
  dimY: "month" | "facility" | "parish" | "source_type"
): {
  xValues: string[];
  yValues: string[];
  matrix: number[][];
} {
  // Extract unique values for each dimension
  const xSet = new Set<string>();
  const ySet = new Set<string>();
  
  const getXValue = (row: Row): string => {
    if (dimX === "month") return String(row.month);
    if (dimX === "facility") return row.facility_code || "Unknown";
    if (dimX === "parish") return row.parish || "Unknown";
    if (dimX === "source_type") return row.source_type || "Unknown";
    return "Unknown";
  };
  
  const getYValue = (row: Row): string => {
    if (dimY === "month") return String(row.month);
    if (dimY === "facility") return row.facility_code || "Unknown";
    if (dimY === "parish") return row.parish || "Unknown";
    if (dimY === "source_type") return row.source_type || "Unknown";
    return "Unknown";
  };
  
  for (const row of rows) {
    xSet.add(getXValue(row));
    ySet.add(getYValue(row));
  }
  
  const xValues = Array.from(xSet).sort();
  const yValues = Array.from(ySet).sort();
  
  // Build matrix
  const matrix: number[][] = [];
  const cellMap = new Map<string, number>();
  
  for (const row of rows) {
    const x = getXValue(row);
    const y = getYValue(row);
    const key = `${x}|${y}`;
    cellMap.set(key, (cellMap.get(key) || 0) + row.value_t);
  }
  
  for (const y of yValues) {
    const rowData: number[] = [];
    for (const x of xValues) {
      const key = `${x}|${y}`;
      rowData.push(cellMap.get(key) || 0);
    }
    matrix.push(rowData);
  }
  
  return { xValues, yValues, matrix };
}

/**
 * Load facility geo data for maps
 */
export function loadFacilitiesGeo(): any[] {
  const geoPath = path.join(process.cwd(), "data", "facilities_geo.json");
  
  if (!fs.existsSync(geoPath)) {
    return [];
  }
  
  const content = fs.readFileSync(geoPath, "utf-8");
  return JSON.parse(content);
}

/**
 * Example usage:
 * 
 * const rows = loadRows();
 * const filtered = filterRows(rows, intent);
 * const aggregated = aggregate(filtered, {grain: "month", groupBy: "facility", metric: "emissions_t"});
 * const heatmapData = normalizeForHeatmap(filtered, "month", "facility");
 */
