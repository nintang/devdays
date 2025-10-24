import { NextRequest, NextResponse } from 'next/server';
import * as csvParse from 'csv-parse/sync';
import { EmissionEntry } from '@/lib/types/emissions';
import { compareEmissionsWithClimateTRACE } from '@/lib/utils/emissions-comparison';
import { emissionsUploadSchema, type EmissionsUploadData } from '@/lib/schemas/emissions';
import { z } from 'zod';

export async function POST(request: NextRequest) {
  try {
    // Get the uploaded file from FormData
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'No file uploaded' },
        { status: 400 }
      );
    }

    // Read and parse CSV
    const csvContent = await file.text();
    const records = csvParse.parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      cast: (value, context) => {
        // Handle scientific notation (e.g., 1.4e+07)
        if (/^-?\d*\.?\d+e[+-]\d+$/i.test(value)) {
          return Number(value);
        }
        // Handle regular numbers
        if (/^-?\d*\.?\d+$/.test(value)) {
          return Number(value);
        }
        return value;
      }
    }) as Array<{
      source_id: string;
      source_name: string;
      source_type: string;
      iso3_country: string;
      climate_trace_sector: string;
      original_inventory_sector: string;
      reporting_period: string;
      temporal_granularity: string;
      gas: string;
      emissions_quantity: number;
      emissions_factor: number;
      emissions_factor_units: string;
      capacity: number;
      capacity_units: string;
      capacity_factor: number;
      activity: number;
      activity_units: string;
      verification_status: string;
      verification_body: string;
      lat: number;
      lon: number;
      climate_trace_asset_id: string;
    }>;

    // Validate records
    const validationResult = await validateEmissionsData(records);
    if (!validationResult.success) {
      return NextResponse.json(
        { 
          error: 'Invalid CSV format',
          message: 'The uploaded CSV file is missing required columns or has invalid data. Please check the file format.',
          details: validationResult.errors,
          expectedColumns: [
            'source_id',
            'source_name',
            'source_type',
            'iso3_country',
            'climate_trace_sector',
            'original_inventory_sector',
            'reporting_period',
            'temporal_granularity',
            'gas',
            'emissions_quantity',
            'emissions_factor',
            'emissions_factor_units',
            'capacity',
            'capacity_units',
            'capacity_factor',
            'activity',
            'activity_units',
            'verification_status',
            'verification_body',
            'lat',
            'lon',
            'climate_trace_asset_id'
          ]
        },
        { status: 400 }
      );
    }

    // Compare with Climate TRACE
    // Group records by facility and gas
    const facilityEmissions = new Map<string, EmissionEntry>();
    
    for (const record of records) {
      const key = `${record.source_id}_${record.gas}`;
      
      facilityEmissions.set(key, {
        source_id: String(record.source_id),
        source_name: record.source_name,
        source_type: record.source_type,
        iso3_country: record.iso3_country,
        original_inventory_sector: record.original_inventory_sector,
        start_time: record.reporting_period,
        end_time: record.reporting_period,
        temporal_granularity: record.temporal_granularity,
        gas: record.gas,
        emissions_quantity: Number(record.emissions_quantity),
        emissions_factor: Number(record.emissions_factor),
        emissions_factor_units: record.emissions_factor_units,
        capacity: Number(record.capacity),
        capacity_units: record.capacity_units,
        capacity_factor: Number(record.capacity_factor),
        activity: Number(record.activity),
        activity_units: record.activity_units,
        lat: Number(record.lat),
        lon: Number(record.lon),
        climate_trace_asset_id: record.climate_trace_asset_id
      } as EmissionEntry);
    }

    const comparisonResults = await compareEmissionsWithClimateTRACE(
      Array.from(facilityEmissions.values()),
      '', // Climate TRACE doesn't require an API key
      {
        tolerancePercent: 10,
        matchingRadius: 1, // 1km radius for facility matching
        requireSectorMatch: true,
      }
    );

    return NextResponse.json({
      status: 'success',
      results: comparisonResults,
      summary: {
        totalFacilities: records.length,
        verified: comparisonResults.filter(r => r.discrepancy.status === 'verified').length,
        minorDiscrepancy: comparisonResults.filter(r => r.discrepancy.status === 'minor_discrepancy').length,
        majorDiscrepancy: comparisonResults.filter(r => r.discrepancy.status === 'major_discrepancy').length,
        notFound: comparisonResults.filter(r => r.discrepancy.status === 'not_found').length,
      }
    });

  } catch (error) {
    console.error('[Facility Comparison] Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function validateEmissionsData(data: any[]): Promise<{ success: boolean; errors: { path: string; message: string }[] }> {
  const result = emissionsUploadSchema.safeParse(data);
  if (!result.success) {
    return {
      success: false,
      errors: result.error.issues.map((issue: z.ZodIssue) => ({
        path: issue.path.join('.'),
        message: issue.message
      }))
    };
  }
  return { success: true, errors: [] };
}