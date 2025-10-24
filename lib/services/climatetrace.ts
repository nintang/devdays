import { CtObservation, CtProvider, CtQuery } from "@/lib/types/climatetrace";

// Phase 1: Mock data - will be replaced with API calls later
export async function fetchCtObservations(query: CtQuery = {}): Promise<CtObservation[]> {
  try {
    // In Phase 2, this will make actual API calls to api.climatetrace.org
    // For now, return mock data from JSON files
    
    const { mockObservations } = await import("@/lib/mockData/ct/power-assets");
    
    // Apply filters to mock data
    let filtered = mockObservations;
    
    if (query.sectors && query.sectors.length > 0) {
      filtered = filtered.filter(obs => query.sectors!.includes(obs.sector));
    }
    
    if (query.period_type) {
      filtered = filtered.filter(obs => obs.period_type === query.period_type);
    }
    
    if (query.year) {
      filtered = filtered.filter(obs => obs.year === query.year);
    }
    
    if (query.month) {
      filtered = filtered.filter(obs => obs.month === query.month);
    }
    
    if (query.gases && query.gases.length > 0) {
      filtered = filtered.filter(obs => query.gases!.includes(obs.gas));
    }
    
    if (query.provider_id) {
      filtered = filtered.filter(obs => obs.provider_id === query.provider_id);
    }
    
    if (query.limit) {
      filtered = filtered.slice(0, query.limit);
    }
    
    return filtered;
  } catch (error) {
    console.error("Error fetching Climate TRACE observations:", error);
    return [];
  }
}

export async function fetchCtProviders(): Promise<CtProvider[]> {
  try {
    const { mockProviders } = await import("@/lib/mockData/ct/providers");
    return mockProviders;
  } catch (error) {
    console.error("Error fetching Climate TRACE providers:", error);
    return [];
  }
}

export async function fetchCtAssetById(assetId: string): Promise<CtObservation[]> {
  try {
    const { mockObservations } = await import("@/lib/mockData/ct/power-assets");
    return mockObservations.filter(obs => obs.asset_id === assetId);
  } catch (error) {
    console.error("Error fetching Climate TRACE asset:", error);
    return [];
  }
}

// Phase 2: API integration (to be implemented later)
// export async function fetchCtObservationsFromAPI(query: CtQuery): Promise<CtObservation[]> {
//   const response = await fetch(`https://api.climatetrace.org/v7/sources/emissions?${buildQueryString(query)}`);
//   const data = await response.json();
//   return transformAPIResponse(data);
// }
