import { parse } from 'csv-parse/sync';
import { EmissionEntry } from '../types/emissions';

export interface TransformedData {
  version: string;
  timestamp: string;
  facilities: {
    [key: string]: {
      name: string;
      type: string;
      sector: string;
      location: {
        lat: number;
        lon: number;
        country: string;
      };
      emissions: {
        [key: string]: {
          value: number;
          unit: string;
          period: {
            start: string;
            end: string;
          };
        };
      };
      metadata: {
        capacity: number;
        capacity_units: string;
        capacity_factor: number;
      };
    };
  };
}

export function transformCSVToClimateTRACE(csvContent: string): TransformedData {
  // Parse CSV content
  const records = parse(csvContent, {
    columns: true,
    skip_empty_lines: true
  });

  // Group by facility
  const facilitiesMap = new Map<string, any[]>();
  records.forEach((record: any) => {
    const entries = facilitiesMap.get(record.source_id) || [];
    entries.push(record);
    facilitiesMap.set(record.source_id, entries);
  });

  // Transform to Climate TRACE format
  const facilities: TransformedData['facilities'] = {};
  
  for (const [facilityId, entries] of facilitiesMap) {
    const baseEntry = entries[0];
    
    facilities[facilityId] = {
      name: baseEntry.source_name,
      type: baseEntry.source_type,
      sector: baseEntry.original_inventory_sector,
      location: {
        lat: Number(baseEntry.lat),
        lon: Number(baseEntry.lon),
        country: baseEntry.iso3_country
      },
      emissions: {},
      metadata: {
        capacity: Number(baseEntry.capacity),
        capacity_units: baseEntry.capacity_units,
        capacity_factor: Number(baseEntry.capacity_factor)
      }
    };

    // Process emissions for each gas type
    entries.forEach(entry => {
      facilities[facilityId].emissions[entry.gas.toLowerCase()] = {
        value: Number(entry.emissions_quantity),
        unit: `metric tons of ${entry.gas}`,
        period: {
          start: entry.start_time,
          end: entry.end_time
        }
      };
    });
  }

  return {
    version: "1.0",
    timestamp: new Date().toISOString(),
    facilities
  };
}

// Helper function to validate transformed data
export function validateTransformedData(data: TransformedData): boolean {
  // Basic validation
  if (!data.version || !data.timestamp || !data.facilities) {
    return false;
  }

  // Validate each facility
  return Object.values(data.facilities).every(facility => {
    return (
      facility.name &&
      facility.sector &&
      facility.location &&
      typeof facility.location.lat === 'number' &&
      typeof facility.location.lon === 'number' &&
      facility.location.country &&
      facility.emissions &&
      Object.keys(facility.emissions).length > 0
    );
  });
}