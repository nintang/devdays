import { EmissionsComparator } from './emissions-comparator';
import { transformCSVToClimateTRACE } from './csv-transformer';
import { EmissionEntry, EmissionsComparisonResult } from '../types/emissions';

// Calculate distance between two coordinates using Haversine formula
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

export interface ComparisonOptions {
  tolerancePercent?: number;
  matchingRadius?: number; // km
  requireSectorMatch?: boolean;
}

export async function compareEmissionsWithClimateTRACE(
  csvData: EmissionEntry[],
  climateTraceApiKey: string,
  options: ComparisonOptions = {}
): Promise<EmissionsComparisonResult[]> {
  // Process the facilities data directly from the parsed CSV data
  // No need to transform CSV since we already have parsed data
  
  // Process the facilities data
  const facilities = EmissionsComparator.processFacilityData(csvData);
  
  // Fetch Climate TRACE data and get matched results
  const climateTraceResults = await fetchClimateTraceData(facilities, climateTraceApiKey);
  
  // Convert the Climate TRACE results to the expected format
  const results: EmissionsComparisonResult[] = climateTraceResults.map(result => {
    const facility = facilities.find(f => f.facility_id === result.facilityId);
    if (!facility) {
      return {
        facility_id: result.facilityId || '',
        facility_name: result.facilityName || '',
        reported_emissions: { co2e: 0, breakdown: { co2: 0, ch4: 0, n2o: 0 } },
        climate_trace_emissions: { co2e: result.emissions },
        discrepancy: { absolute: 0, percentage: 0, status: 'not_found' as const },
        sector: result.sector || '',
        period: { start: '2023-01', end: '2023-01' }
      };
    }

    const reportedCO2e = facility.emissions.co2e;
    const climateTraceCO2e = result.emissions;
    const absoluteDiff = reportedCO2e - climateTraceCO2e;
    const percentageDiff = climateTraceCO2e > 0 ? (absoluteDiff / climateTraceCO2e) * 100 : 0;
    
    let status: 'verified' | 'minor_discrepancy' | 'major_discrepancy' | 'not_found' = 'verified';
    if (Math.abs(percentageDiff) > 20) {
      status = 'major_discrepancy';
    } else if (Math.abs(percentageDiff) > 5) {
      status = 'minor_discrepancy';
    }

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
        co2e: climateTraceCO2e,
        uncertainty_range: undefined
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
  
  return results;
}

async function fetchClimateTraceData(
  facilities: any[],
  apiKey: string
): Promise<any> {
  try {
    console.log('🔍 [Climate TRACE] Starting data fetch for', facilities.length, 'facilities');
    console.log('🔍 [Climate TRACE] Sample facility data:', facilities[0]);
    
    // Import the Climate TRACE API client
    const { sourcesRanked } = await import('@/lib/api');
    
    // For each facility, try to find matching Climate TRACE sources
    const climateTraceResults = [];
    
    for (const facility of facilities) {
      try {
        console.log(`🔍 [Climate TRACE] Processing facility: ${facility.facility_name}`);
        console.log(`🔍 [Climate TRACE] Facility sector: ${facility.sector}`);
        console.log(`🔍 [Climate TRACE] Facility country: ${facility.location?.country}`);
        
        // Search for sources by sector and location
        // Map facility sectors to Climate TRACE sectors
        const sectorMap: { [key: string]: string[] } = {
          'oil-and-gas': ['oil-and-gas', 'fossil-fuel-operations'],
          'power': ['power', 'electricity-generation'],
          'manufacturing': ['manufacturing', 'industrial', 'cement', 'steel'],
          'waste': ['waste', 'waste-management'],
          'transportation': ['transportation', 'transport']
        };
        
        const searchSectors = sectorMap[facility.sector] || [facility.sector];
        
        const response = await sourcesRanked({
          query: {
            sectors: searchSectors,
            limit: 100, // Get more results to find matches
            year: 2023, // Match the year from the CSV data
          }
        });

        console.log(`🔍 [Climate TRACE] API Response for ${facility.facility_name}:`, {
          error: response.error,
          dataLength: response.data ? (Array.isArray(response.data) ? response.data.length : 'not array') : 'no data'
        });

        if (response.error || !response.data) {
          console.warn(`❌ [Climate TRACE] No data found for facility: ${facility.facility_name}`, response.error);
          continue;
        }

        const sources = Array.isArray(response.data) ? response.data : [];
        console.log(`🔍 [Climate TRACE] Found ${sources.length} sources for ${facility.facility_name}`);
        
        // Log first few sources for debugging
        if (sources.length > 0) {
          console.log(`🔍 [Climate TRACE] Sample sources:`, sources.slice(0, 3).map(s => ({
            id: s.id,
            name: s.name,
            sector: s.sector,
            country: s.country,
            emissions: s.emissionsQuantity
          })));
        }
        
        // Find the best match based on name similarity and coordinates
        let bestMatch = null;
        let bestScore = 0;
        
        for (const source of sources) {
          let score = 0;
          
          // ID-based matching (highest priority)
          if (facility.climate_trace_asset_id && source.id) {
            // Extract numeric ID from climate_trace_asset_id (e.g., "CT-OG-1753270" -> "1753270")
            const facilityId = facility.climate_trace_asset_id.split('-').pop();
            if (facilityId && String(source.id) === facilityId) {
              score += 200; // Very high score for exact ID match
            }
          }
          
          // Name similarity (improved matching)
          if (facility.facility_name && source.name) {
            const facilityName = facility.facility_name.toLowerCase().trim();
            const sourceName = source.name.toLowerCase().trim();
            
            // Exact match
            if (facilityName === sourceName) {
              score += 100;
            }
            // Substring match (either direction)
            else if (facilityName.includes(sourceName) || sourceName.includes(facilityName)) {
              score += 60;
            }
            // Partial word matching
            else {
              const facilityWords = facilityName.split(/[\s,.-]+/).filter(w => w.length > 2);
              const sourceWords = sourceName.split(/[\s,.-]+/).filter(w => w.length > 2);
              
              let wordMatches = 0;
              for (const fWord of facilityWords) {
                for (const sWord of sourceWords) {
                  if (fWord === sWord) {
                    wordMatches += 2;
                  } else if (fWord.includes(sWord) || sWord.includes(fWord)) {
                    wordMatches += 1;
                  }
                }
              }
              
              if (wordMatches > 0) {
                score += Math.min(wordMatches * 8, 50); // Cap at 50 points
              }
            }
          }
          
          // Sector match (with mapping)
          if (facility.sector && source.sector) {
            const sectorMap: { [key: string]: string[] } = {
              'oil-and-gas': ['oil-and-gas', 'fossil-fuel-operations', 'oil', 'gas'],
              'power': ['power', 'electricity-generation', 'electricity'],
              'manufacturing': ['manufacturing', 'industrial', 'cement', 'steel'],
              'waste': ['waste', 'waste-management', 'landfill'],
              'transportation': ['transportation', 'transport', 'aviation', 'shipping']
            };
            
            const facilitySector = facility.sector.toLowerCase();
            const sourceSector = source.sector.toLowerCase();
            
            if (facilitySector === sourceSector) {
              score += 40;
            } else if (sectorMap[facilitySector]?.includes(sourceSector) || 
                      Object.values(sectorMap).some(sectors => 
                        sectors.includes(facilitySector) && sectors.includes(sourceSector)
                      )) {
              score += 25;
            }
          }
          
          // Country match
          if (facility.location?.country && source.country) {
            const facilityCountry = facility.location.country.toLowerCase();
            const sourceCountry = source.country.toLowerCase();
            
            if (facilityCountry === sourceCountry) {
              score += 30;
            } else if (facilityCountry === 'usa' && sourceCountry === 'us') {
              score += 30;
            }
          }
          
          // Geographic proximity (if coordinates available)
          if (facility.location?.lat && facility.location?.lon && 
              source.centroid?.lat && source.centroid?.lon) {
            const distance = calculateDistance(
              facility.location.lat, facility.location.lon,
              source.centroid.lat, source.centroid.lon
            );
            
            if (distance < 10) { // Within 10km
              score += 40;
            } else if (distance < 50) { // Within 50km
              score += 20;
            } else if (distance < 100) { // Within 100km
              score += 10;
            }
          }
          
          if (score > bestScore) {
            bestScore = score;
            bestMatch = source;
          }
        }
        
        console.log(`🔍 [Climate TRACE] Best match for ${facility.facility_name}:`, {
          match: bestMatch ? {
            id: bestMatch.id,
            name: bestMatch.name,
            sector: bestMatch.sector,
            country: bestMatch.country
          } : null,
          score: bestScore
        });
        
        if (bestMatch && bestScore > 15) { // Lowered threshold for better matching
          console.log(`✅ [Climate TRACE] Found match for ${facility.facility_name} with score ${bestScore}`);
          
          // Fetch detailed information for the matched source
          try {
            const detailResponse = await fetch(
              `https://api.climatetrace.org/v7/sources/${bestMatch.id}?gas=co2&start=2023&end=2023`
            );
            
            console.log(`🔍 [Climate TRACE] Detail API response for ${bestMatch.id}:`, {
              status: detailResponse.status,
              ok: detailResponse.ok
            });
            
            if (detailResponse.ok) {
              const sourceDetails = await detailResponse.json();
              console.log(`🔍 [Climate TRACE] Source details for ${bestMatch.id}:`, {
                totals: sourceDetails.totals,
                centroid: sourceDetails.centroid,
                name: sourceDetails.name
              });
              
              climateTraceResults.push({
                facilityId: facility.facility_id,
                facilityName: facility.facility_name,
                climateTraceId: bestMatch.id,
                climateTraceName: bestMatch.name,
                matchScore: bestScore,
                emissions: sourceDetails.totals?.emissionsQuantity || 0,
                sector: bestMatch.sector,
                subsector: bestMatch.subsector,
                coordinates: sourceDetails.centroid,
                details: sourceDetails
              });
            } else {
              console.warn(`❌ [Climate TRACE] Failed to fetch details for ${bestMatch.id}: ${detailResponse.status}`);
            }
          } catch (detailError) {
            console.warn(`❌ [Climate TRACE] Error fetching details for source ${bestMatch.id}:`, detailError);
          }
        } else {
          console.log(`❌ [Climate TRACE] No suitable match found for ${facility.facility_name} (best score: ${bestScore})`);
        }
        
      } catch (facilityError) {
        console.warn(`❌ [Climate TRACE] Error processing facility ${facility.facility_name}:`, facilityError);
      }
    }
    
    console.log(`🔍 [Climate TRACE] Final results:`, {
      totalFacilities: facilities.length,
      matchesFound: climateTraceResults.length,
      results: climateTraceResults.map(r => ({
        facilityName: r.facilityName,
        climateTraceName: r.climateTraceName,
        emissions: r.emissions,
        matchScore: r.matchScore
      }))
    });
    
    return climateTraceResults;
    
  } catch (error) {
    console.error('❌ [Climate TRACE] Error fetching Climate TRACE data:', error);
  return [];
  }
}

// Export types for use in the UI
export type {
  EmissionEntry,
  EmissionsComparisonResult,
  FacilityEmissions
} from '../types/emissions';