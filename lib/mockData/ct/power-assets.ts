import { CtObservation } from "@/lib/types/climatetrace";

// Generate 20 power facilities with comprehensive data
const facilities = [
  {
    asset_id: "power_001",
    asset_name: "Big Bend Power Station",
    asset_type: "coal",
    sector: "power",
    subsector: "coal",
    country_iso: "USA",
    lat: 27.7658,
    lon: -82.3954,
    owner_name: "Tampa Electric Company",
    owner_parent: "Emera Inc.",
    owner_grouping: "Emera",
    owner_percent: 100
  },
  {
    asset_id: "power_002", 
    asset_name: "Parish Generating Station",
    asset_type: "gas",
    sector: "power",
    subsector: "gas",
    country_iso: "Na",
    lat: 29.7604,
    lon: -95.3698,
    owner_name: "NRG Energy",
    owner_parent: "NRG Energy Inc.",
    owner_grouping: "NRG",
    owner_percent: 100
  },
  {
    asset_id: "power_003",
    asset_name: "Moss Landing Power Plant",
    asset_type: "gas",
    sector: "power", 
    subsector: "gas",
    country_iso: "USA",
    lat: 36.8044,
    lon: -121.7844,
    owner_name: "Vistra Corp",
    owner_parent: "Vistra Energy Corp",
    owner_grouping: "Vistra",
    owner_percent: 100
  },
  {
    asset_id: "power_004",
    asset_name: "James H. Miller Jr. Electric Generating Plant",
    asset_type: "coal",
    sector: "power",
    subsector: "coal", 
    country_iso: "USA",
    lat: 33.3201,
    lon: -87.1422,
    owner_name: "Southern Company",
    owner_parent: "Southern Company",
    owner_grouping: "Southern Company",
    owner_percent: 100
  },
  {
    asset_id: "power_005",
    asset_name: "Monroe Power Plant",
    asset_type: "coal",
    sector: "power",
    subsector: "coal",
    country_iso: "USA", 
    lat: 42.0578,
    lon: -83.1556,
    owner_name: "DTE Energy",
    owner_parent: "DTE Energy Company",
    owner_grouping: "DTE",
    owner_percent: 100
  },
  {
    asset_id: "power_006",
    asset_name: "Pleasant Prairie Power Plant",
    asset_type: "coal",
    sector: "power",
    subsector: "coal",
    country_iso: "USA",
    lat: 42.5111,
    lon: -87.8864,
    owner_name: "Wisconsin Electric Power Company",
    owner_parent: "WEC Energy Group",
    owner_grouping: "WEC Energy",
    owner_percent: 100
  },
  {
    asset_id: "power_007",
    asset_name: "Jeffrey Energy Center",
    asset_type: "coal",
    sector: "power",
    subsector: "coal",
    country_iso: "USA",
    lat: 39.2695,
    lon: -95.7808,
    owner_name: "Westar Energy",
    owner_parent: "Evergy Inc.",
    owner_grouping: "Evergy",
    owner_percent: 100
  },
  {
    asset_id: "power_008",
    asset_name: "Bowen Steam Electric Generating Plant",
    asset_type: "coal",
    sector: "power",
    subsector: "coal",
    country_iso: "USA",
    lat: 34.0418,
    lon: -84.9618,
    owner_name: "Georgia Power Company",
    owner_parent: "Southern Company",
    owner_grouping: "Southern Company",
    owner_percent: 100
  },
  {
    asset_id: "power_009",
    asset_name: "Martin Lake Power Plant",
    asset_type: "coal",
    sector: "power",
    subsector: "coal",
    country_iso: "USA",
    lat: 32.4648,
    lon: -94.8233,
    owner_name: "Luminant",
    owner_parent: "Vistra Energy Corp",
    owner_grouping: "Vistra",
    owner_percent: 100
  },
  {
    asset_id: "power_010",
    asset_name: "Plant Scherer",
    asset_type: "coal",
    sector: "power",
    subsector: "coal",
    country_iso: "USA",
    lat: 33.0439,
    lon: -83.7286,
    owner_name: "Georgia Power Company",
    owner_parent: "Southern Company", 
    owner_grouping: "Southern Company",
    owner_percent: 75
  },
  {
    asset_id: "power_011",
    asset_name: "Kemper County Energy Facility",
    asset_type: "gas",
    sector: "power",
    subsector: "gas",
    country_iso: "USA",
    lat: 32.8465,
    lon: -88.6589,
    owner_name: "Mississippi Power Company",
    owner_parent: "Southern Company",
    owner_grouping: "Southern Company",
    owner_percent: 100
  },
  {
    asset_id: "power_012",
    asset_name: "Four Corners Power Plant",
    asset_type: "coal",
    sector: "power",
    subsector: "coal",
    country_iso: "USA",
    lat: 36.6681,
    lon: -108.5056,
    owner_name: "Arizona Public Service",
    owner_parent: "Pinnacle West Capital Corporation",
    owner_grouping: "Pinnacle West",
    owner_percent: 100
  },
  {
    asset_id: "power_013",
    asset_name: "San Juan Generating Station",
    asset_type: "coal",
    sector: "power",
    subsector: "coal",
    country_iso: "USA",
    lat: 36.7594,
    lon: -108.3236,
    owner_name: "Public Service Company of New Mexico",
    owner_parent: "PNM Resources",
    owner_grouping: "PNM Resources",
    owner_percent: 100
  },
  {
    asset_id: "power_014",
    asset_name: "Colstrip Steam Electric Station",
    asset_type: "coal",
    sector: "power",
    subsector: "coal",
    country_iso: "USA",
    lat: 45.8853,
    lon: -106.6231,
    owner_name: "NorthWestern Energy",
    owner_parent: "NorthWestern Corporation",
    owner_grouping: "NorthWestern",
    owner_percent: 50
  },
  {
    asset_id: "power_015",
    asset_name: "Centralia Power Plant",
    asset_type: "coal",
    sector: "power",
    subsector: "coal",
    country_iso: "USA",
    lat: 46.7164,
    lon: -122.9553,
    owner_name: "TransAlta Corporation",
    owner_parent: "TransAlta Corporation",
    owner_grouping: "TransAlta",
    owner_percent: 100
  },
  {
    asset_id: "power_016",
    asset_name: "Haynes Generating Station",
    asset_type: "gas",
    sector: "power",
    subsector: "gas",
    country_iso: "USA",
    lat: 34.0522,
    lon: -118.2437,
    owner_name: "Los Angeles Department of Water and Power",
    owner_parent: "City of Los Angeles",
    owner_grouping: "LADWP",
    owner_percent: 100
  },
  {
    asset_id: "power_017",
    asset_name: "Raven Power Plant",
    asset_type: "gas",
    sector: "power",
    subsector: "gas",
    country_iso: "USA",
    lat: 39.2904,
    lon: -76.6122,
    owner_name: "Exelon Corporation",
    owner_parent: "Exelon Corporation",
    owner_grouping: "Exelon",
    owner_percent: 100
  },
  {
    asset_id: "power_018",
    asset_name: "Crystal River Energy Complex",
    asset_type: "coal",
    sector: "power",
    subsector: "coal",
    country_iso: "USA",
    lat: 28.9022,
    lon: -82.5928,
    owner_name: "Duke Energy",
    owner_parent: "Duke Energy Corporation",
    owner_grouping: "Duke Energy",
    owner_percent: 100
  },
  {
    asset_id: "power_019",
    asset_name: "Marshall Steam Station",
    asset_type: "coal",
    sector: "power",
    subsector: "coal",
    country_iso: "USA",
    lat: 35.7796,
    lon: -80.8943,
    owner_name: "Duke Energy",
    owner_parent: "Duke Energy Corporation",
    owner_grouping: "Duke Energy",
    owner_percent: 100
  },
  {
    asset_id: "power_020",
    asset_name: "Gavin Power Plant",
    asset_type: "coal",
    sector: "power",
    subsector: "coal",
    country_iso: "USA",
    lat: 38.9378,
    lon: -82.1206,
    owner_name: "American Electric Power",
    owner_parent: "American Electric Power Company",
    owner_grouping: "AEP",
    owner_percent: 100
  }
];

// Generate observations for each facility
export const mockObservations: CtObservation[] = [];

facilities.forEach(facility => {
  // Determine provider based on facility characteristics
  const providers = ["watttime", "gem", "transitionzero", "climate_trace", "carbon_monitor"];
  const provider_id = providers[Math.floor(Math.random() * providers.length)];
  
  // Generate annual data for 2021-2024
  for (let year = 2021; year <= 2024; year++) {
    // Annual CO2e-100
    mockObservations.push({
      asset_id: facility.asset_id,
      asset_name: facility.asset_name,
      asset_type: facility.asset_type,
      sector: facility.sector,
      subsector: facility.subsector,
      country_iso: facility.country_iso,
      lat: facility.lat,
      lon: facility.lon,
      period_type: "annual",
      year: year,
      gas: "CO2e-100",
      emissions_tons: Math.floor(Math.random() * 5000000) + 1000000, // 1M-6M tons
      activity_value: Math.floor(Math.random() * 10000000) + 5000000, // 5M-15M MWh
      activity_units: "MWh",
      capacity: Math.floor(Math.random() * 2000) + 1000, // 1GW-3GW
      capacity_factor: Math.random() * 0.4 + 0.5, // 0.5-0.9
      emission_factor: Math.random() * 0.5 + 0.8, // 0.8-1.3 tCO2/MWh
      emission_factor_units: "tCO2/MWh",
      owner_name: facility.owner_name,
      owner_parent: facility.owner_parent,
      owner_grouping: facility.owner_grouping,
      owner_percent: facility.owner_percent,
      provider_id: provider_id,
      inventory_created_at: `${year}-01-15T00:00:00Z`,
      inventory_modified_at: `${year}-12-31T23:59:59Z`,
      ct_release: "v4.0",
      data_quality: "estimated"
    });

    // Annual CO2
    mockObservations.push({
      asset_id: facility.asset_id,
      asset_name: facility.asset_name,
      asset_type: facility.asset_type,
      sector: facility.sector,
      subsector: facility.subsector,
      country_iso: facility.country_iso,
      lat: facility.lat,
      lon: facility.lon,
      period_type: "annual",
      year: year,
      gas: "CO2",
      emissions_tons: Math.floor(Math.random() * 4500000) + 950000, // ~95% of CO2e
      activity_value: Math.floor(Math.random() * 10000000) + 5000000,
      activity_units: "MWh",
      capacity: Math.floor(Math.random() * 2000) + 1000,
      capacity_factor: Math.random() * 0.4 + 0.5,
      emission_factor: Math.random() * 0.45 + 0.75,
      emission_factor_units: "tCO2/MWh",
      owner_name: facility.owner_name,
      owner_parent: facility.owner_parent,
      owner_grouping: facility.owner_grouping,
      owner_percent: facility.owner_percent,
      provider_id: provider_id,
      inventory_created_at: `${year}-01-15T00:00:00Z`,
      inventory_modified_at: `${year}-12-31T23:59:59Z`,
      ct_release: "v4.0",
      data_quality: "estimated"
    });

    // Monthly data for 2021-2024 (only for some facilities to show granularity)
    if (Math.random() > 0.3) { // 70% of facilities have monthly data
      for (let month = 1; month <= 12; month++) {
        const monthlyFactor = (Math.random() * 0.3 + 0.7) / 12; // Seasonal variation
        
        mockObservations.push({
          asset_id: facility.asset_id,
          asset_name: facility.asset_name,
          asset_type: facility.asset_type,
          sector: facility.sector,
          subsector: facility.subsector,
          country_iso: facility.country_iso,
          lat: facility.lat,
          lon: facility.lon,
          period_type: "monthly",
          year: year,
          month: month,
          gas: "CO2e-100",
          emissions_tons: Math.floor((Math.random() * 5000000) + 1000000) * monthlyFactor,
          activity_value: Math.floor((Math.random() * 10000000) + 5000000) * monthlyFactor,
          activity_units: "MWh",
          capacity: Math.floor(Math.random() * 2000) + 1000,
          capacity_factor: Math.random() * 0.4 + 0.5,
          emission_factor: Math.random() * 0.5 + 0.8,
          emission_factor_units: "tCO2/MWh",
          owner_name: facility.owner_name,
          owner_parent: facility.owner_parent,
          owner_grouping: facility.owner_grouping,
          owner_percent: facility.owner_percent,
          provider_id: provider_id,
          inventory_created_at: `${year}-${month.toString().padStart(2, '0')}-15T00:00:00Z`,
          inventory_modified_at: `${year}-${month.toString().padStart(2, '0')}-28T23:59:59Z`,
          ct_release: "v4.0",
          data_quality: "estimated"
        });
      }
    }
  }
});
