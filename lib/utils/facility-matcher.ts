import { CtObservation, FacilityMatch } from "@/lib/types/climatetrace";

interface CompanySubmission {
  facility_id: string;
  facility_name: string;
  company_name: string;
  facility_location_state: string;
  facility_location_county_parish: string;
  lat?: number;
  lon?: number;
  owner_name?: string;
  owner_parent?: string;
  owner_grouping?: string;
}

/**
 * Calculate distance between two coordinates using Haversine formula
 */
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

/**
 * Calculate fuzzy string similarity using simple Levenshtein distance
 */
function calculateStringSimilarity(str1: string, str2: string): number {
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();
  
  if (s1 === s2) return 1;
  if (s1.length === 0 || s2.length === 0) return 0;
  
  const matrix = Array(s2.length + 1).fill(null).map(() => Array(s1.length + 1).fill(null));
  
  for (let i = 0; i <= s1.length; i++) matrix[0][i] = i;
  for (let j = 0; j <= s2.length; j++) matrix[j][0] = j;
  
  for (let j = 1; j <= s2.length; j++) {
    for (let i = 1; i <= s1.length; i++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1,     // deletion
        matrix[j - 1][i] + 1,     // insertion
        matrix[j - 1][i - 1] + cost // substitution
      );
    }
  }
  
  const maxLength = Math.max(s1.length, s2.length);
  return 1 - (matrix[s2.length][s1.length] / maxLength);
}

/**
 * Match company submissions to Climate TRACE observations
 */
export function matchFacilities(
  companySubmissions: CompanySubmission[],
  ctObservations: CtObservation[]
): FacilityMatch[] {
  const matches: FacilityMatch[] = [];
  
  // Group CT observations by asset_id to get unique facilities
  const ctFacilities = new Map<string, CtObservation>();
  ctObservations.forEach(obs => {
    if (!ctFacilities.has(obs.asset_id)) {
      ctFacilities.set(obs.asset_id, obs);
    }
  });
  
  companySubmissions.forEach(company => {
    let bestMatch: FacilityMatch | null = null;
    let bestScore = 0;
    
    ctFacilities.forEach((ctObs, assetId) => {
      let score = 0;
      let matchMethod: FacilityMatch['match_method'] = 'name_fuzzy';
      
      // 1. Name similarity (weight: 40%)
      if (company.facility_name && ctObs.asset_name) {
        const nameSimilarity = calculateStringSimilarity(company.facility_name, ctObs.asset_name);
        score += nameSimilarity * 0.4;
      }
      
      // 2. Geographic proximity (weight: 30%)
      if (company.lat && company.lon && ctObs.lat && ctObs.lon) {
        const distance = calculateDistance(company.lat, company.lon, ctObs.lat, ctObs.lon);
        // Score decreases with distance (max 50km for full score)
        const geoScore = Math.max(0, 1 - (distance / 50));
        score += geoScore * 0.3;
        if (geoScore > 0.8) {
          matchMethod = 'geo_proximity';
        }
      }
      
      // 3. Owner grouping match (weight: 30%)
      if (company.owner_grouping && ctObs.owner_grouping) {
        const ownerSimilarity = calculateStringSimilarity(company.owner_grouping, ctObs.owner_grouping);
        score += ownerSimilarity * 0.3;
        if (ownerSimilarity > 0.9) {
          matchMethod = 'owner_grouping';
        }
      }
      
      // Combined method if multiple criteria are strong
      if (score > 0.7 && 
          (company.facility_name && ctObs.asset_name && 
           calculateStringSimilarity(company.facility_name, ctObs.asset_name) > 0.8) &&
          (company.lat && company.lon && ctObs.lat && ctObs.lon && 
           calculateDistance(company.lat, company.lon, ctObs.lat, ctObs.lon) < 25)) {
        matchMethod = 'combined';
      }
      
      if (score > bestScore) {
        const distance = (company.lat && company.lon && ctObs.lat && ctObs.lon) 
          ? calculateDistance(company.lat, company.lon, ctObs.lat, ctObs.lon)
          : undefined;
          
        bestMatch = {
          facility_id: company.facility_id,
          ct_asset_id: assetId,
          match_confidence: score,
          match_method: matchMethod,
          distance_km: distance
        };
        bestScore = score;
      }
    });
    
    if (bestMatch && bestScore > 0.3) { // Minimum threshold for a match
      matches.push(bestMatch);
    }
  });
  
  return matches;
}

/**
 * Find potential matches for a specific facility
 */
export function findPotentialMatches(
  companySubmission: CompanySubmission,
  ctObservations: CtObservation[]
): Array<FacilityMatch & { reason: string }> {
  const ctFacilities = new Map<string, CtObservation>();
  ctObservations.forEach(obs => {
    if (!ctFacilities.has(obs.asset_id)) {
      ctFacilities.set(obs.asset_id, obs);
    }
  });
  
  const candidates: Array<FacilityMatch & { reason: string }> = [];
  
  ctFacilities.forEach((ctObs, assetId) => {
    let score = 0;
    let reasons: string[] = [];
    
    // Name similarity
    if (companySubmission.facility_name && ctObs.asset_name) {
      const nameSimilarity = calculateStringSimilarity(companySubmission.facility_name, ctObs.asset_name);
      if (nameSimilarity > 0.5) {
        score += nameSimilarity * 0.4;
        reasons.push(`Name similarity: ${(nameSimilarity * 100).toFixed(1)}%`);
      }
    }
    
    // Geographic proximity
    if (companySubmission.lat && companySubmission.lon && ctObs.lat && ctObs.lon) {
      const distance = calculateDistance(companySubmission.lat, companySubmission.lon, ctObs.lat, ctObs.lon);
      if (distance < 100) { // Within 100km
        const geoScore = Math.max(0, 1 - (distance / 50));
        score += geoScore * 0.3;
        reasons.push(`Distance: ${distance.toFixed(1)}km`);
      }
    }
    
    // Owner grouping
    if (companySubmission.owner_grouping && ctObs.owner_grouping) {
      const ownerSimilarity = calculateStringSimilarity(companySubmission.owner_grouping, ctObs.owner_grouping);
      if (ownerSimilarity > 0.6) {
        score += ownerSimilarity * 0.3;
        reasons.push(`Owner match: ${(ownerSimilarity * 100).toFixed(1)}%`);
      }
    }
    
    if (score > 0.3) {
      candidates.push({
        facility_id: companySubmission.facility_id,
        ct_asset_id: assetId,
        match_confidence: score,
        match_method: 'combined',
        reason: reasons.join(', ')
      });
    }
  });
  
  return candidates.sort((a, b) => b.match_confidence - a.match_confidence);
}
