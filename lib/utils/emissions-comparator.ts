import { EmissionEntry, FacilityEmissions, EmissionsComparisonResult, calculateCO2e, standardizeSector, GWP_FACTORS } from '../types/emissions';

export class EmissionsComparator {
  /**
   * Process raw emissions data into standardized facility format
   */
  static processFacilityData(entries: EmissionEntry[]): FacilityEmissions[] {
    const facilitiesMap = new Map<string, EmissionEntry[]>();
    
    // Group entries by facility
    entries.forEach(entry => {
      const entries = facilitiesMap.get(entry.source_id) || [];
      entries.push(entry);
      facilitiesMap.set(entry.source_id, entries);
    });

    // Process each facility's entries
    return Array.from(facilitiesMap.entries()).map(([facilityId, entries]) => {
      const baseEntry = entries[0];
      
      // Sum emissions by gas type
      const emissionsByGas = entries.reduce((acc, entry) => {
        const gas = entry.gas.toLowerCase();
        if (['co2', 'ch4', 'n2o'].includes(gas)) {
          acc[gas] = (acc[gas] || 0) + entry.emissions_quantity;
        }
        return acc;
      }, {} as { [key: string]: number });

      // Calculate CO2e
      const co2e = calculateCO2e(emissionsByGas);

      return {
        facility_id: facilityId,
        facility_name: baseEntry.source_name,
        sector: standardizeSector(baseEntry.original_inventory_sector),
        location: {
          lat: baseEntry.lat,
          lon: baseEntry.lon,
          country: baseEntry.iso3_country
        },
        emissions: {
          co2: emissionsByGas.co2 || 0,
          ch4: emissionsByGas.ch4 || 0,
          n2o: emissionsByGas.n2o || 0,
          co2e
        },
        period: {
          start: baseEntry.start_time,
          end: baseEntry.end_time
        },
        metadata: {
          capacity: baseEntry.capacity,
          capacity_units: baseEntry.capacity_units,
          capacity_factor: baseEntry.capacity_factor
        },
        climate_trace_asset_id: baseEntry.climate_trace_asset_id
      };
    });
  }

  /**
   * Compare facility emissions with Climate TRACE data
   */
  static compareWithClimateTRACE(
    facilities: FacilityEmissions[],
    climateTraceData: any // Type this based on actual Climate TRACE API response
  ): EmissionsComparisonResult[] {
    return facilities.map(facility => {
      // Find matching Climate TRACE facility
      const traceMatch = this.findMatchingTraceFacility(facility, climateTraceData);
      
      if (!traceMatch) {
        return this.createNotFoundResult(facility);
      }

      const traceCO2e = traceMatch.emissions.co2e;
      const reportedCO2e = facility.emissions.co2e;
      
      // Calculate discrepancy
      const absoluteDiff = reportedCO2e - traceCO2e;
      const percentageDiff = (absoluteDiff / traceCO2e) * 100;
      
      // Determine status based on discrepancy
      const status = this.determineComparisonStatus(percentageDiff);

      return {
        facility_id: facility.facility_id,
        facility_name: facility.facility_name,
        reported_emissions: {
          co2e: reportedCO2e,
          breakdown: {
            co2: facility.emissions.co2,
            ch4: facility.emissions.ch4,
            n2o: facility.emissions.n2o
          }
        },
        climate_trace_emissions: {
          co2e: traceCO2e,
          uncertainty_range: traceMatch.emissions.uncertainty_range
        },
        discrepancy: {
          absolute: absoluteDiff,
          percentage: percentageDiff,
          status
        },
        sector: facility.sector,
        period: facility.period
      };
    });
  }

  private static findMatchingTraceFacility(facility: FacilityEmissions, climateTraceData: any) {
    console.log(`🔍 [Facility Matching] Looking for matches for: ${facility.facility_name}`);
    console.log(`🔍 [Facility Matching] Climate TRACE data available:`, {
      isArray: Array.isArray(climateTraceData),
      length: climateTraceData ? climateTraceData.length : 0,
      sample: climateTraceData ? climateTraceData.slice(0, 2) : null
    });
    
    if (!climateTraceData || !Array.isArray(climateTraceData)) {
      console.log(`❌ [Facility Matching] No Climate TRACE data available for ${facility.facility_name}`);
      return null;
    }
    
    // Find the best match from Climate TRACE data
    let bestMatch = null;
    let bestScore = 0;
    
    for (const traceFacility of climateTraceData) {
      let score = 0;
      
      // Match by facility ID if available
      if (traceFacility.facilityId === facility.facility_id) {
        score += 100;
      }
      
      // Name similarity
      if (traceFacility.facilityName && facility.facility_name) {
        const facilityName = facility.facility_name.toLowerCase();
        const traceName = traceFacility.facilityName.toLowerCase();
        
        if (facilityName.includes(traceName) || traceName.includes(facilityName)) {
          score += 50;
        }
        
        // Check for common words
        const facilityWords = facilityName.split(/\s+/);
        const traceWords = traceName.split(/\s+/);
        const commonWords = facilityWords.filter(word => 
          traceWords.some(tWord => tWord.includes(word) || word.includes(tWord))
        );
        score += commonWords.length * 10;
      }
      
      // Sector match
      if (traceFacility.sector && facility.sector) {
        if (traceFacility.sector === facility.sector) {
          score += 30;
        }
      }
      
      // Geographic proximity (if coordinates are available)
      if (traceFacility.coordinates && facility.location.lat && facility.location.lon) {
        const distance = this.calculateDistance(
          facility.location.lat, facility.location.lon,
          traceFacility.coordinates.latitude, traceFacility.coordinates.longitude
        );
        
        // Score based on distance (closer = higher score)
        if (distance < 1) score += 40; // Within 1km
        else if (distance < 5) score += 30; // Within 5km
        else if (distance < 10) score += 20; // Within 10km
        else if (distance < 50) score += 10; // Within 50km
      }
      
      if (score > bestScore) {
        bestScore = score;
        bestMatch = traceFacility;
      }
    }
    
    // Only return a match if the score is above a threshold
    if (bestScore > 30) {
      console.log(`✅ [Facility Matching] Found match for ${facility.facility_name}:`, {
        climateTraceName: bestMatch.climateTraceName,
        score: bestScore,
        emissions: bestMatch.emissions
      });
      return {
        emissions: {
          co2e: bestMatch.emissions || 0,
          uncertainty_range: { min: 0, max: 0 } // Placeholder
        },
        match_score: bestScore,
        climate_trace_id: bestMatch.climateTraceId,
        climate_trace_name: bestMatch.climateTraceName
      };
    }
    
    console.log(`❌ [Facility Matching] No match found for ${facility.facility_name} (best score: ${bestScore})`);
    return null;
  }
  
  private static calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private static determineComparisonStatus(
    percentageDiff: number
  ): EmissionsComparisonResult['discrepancy']['status'] {
    const absDiff = Math.abs(percentageDiff);
    if (absDiff < 10) return 'verified';
    if (absDiff < 25) return 'minor_discrepancy';
    return 'major_discrepancy';
  }

  private static createNotFoundResult(facility: FacilityEmissions): EmissionsComparisonResult {
    return {
      facility_id: facility.facility_id,
      facility_name: facility.facility_name,
      reported_emissions: {
        co2e: facility.emissions.co2e,
        breakdown: {
          co2: facility.emissions.co2,
          ch4: facility.emissions.ch4,
          n2o: facility.emissions.n2o
        }
      },
      climate_trace_emissions: {
        co2e: 0
      },
      discrepancy: {
        absolute: 0,
        percentage: 0,
        status: 'not_found'
      },
      sector: facility.sector,
      period: facility.period
    };
  }
}

// Export a function to parse CSV data
export async function parseEmissionsCSV(csvContent: string): Promise<EmissionEntry[]> {
  // Use a CSV parser library like papaparse
  // This is a placeholder - implement actual CSV parsing
  return [];
}