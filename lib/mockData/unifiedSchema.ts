export interface SchemaField {
  name: string
  label: string
  category: 'common' | 'epa' | 'cdp' | 'ldeq' | 'power'
  required: boolean
  type: 'string' | 'number' | 'date' | 'json'
  description?: string
}

export const unifiedSchema: SchemaField[] = [
  // Common Fields
  {
    name: 'reporting_year',
    label: 'Reporting Year',
    category: 'common',
    required: true,
    type: 'number',
    description: 'The year for which emissions data is reported'
  },
  {
    name: 'company_id',
    label: 'Company ID',
    category: 'common',
    required: true,
    type: 'string',
    description: 'Unique identifier for the company'
  },
  {
    name: 'company_name',
    label: 'Company Name',
    category: 'common',
    required: true,
    type: 'string',
    description: 'Legal name of the reporting company'
  },
  {
    name: 'facility_id',
    label: 'Facility ID',
    category: 'common',
    required: true,
    type: 'string',
    description: 'Unique identifier for the facility'
  },
  {
    name: 'facility_name',
    label: 'Facility Name',
    category: 'common',
    required: true,
    type: 'string',
    description: 'Name of the facility'
  },
  {
    name: 'facility_location_state',
    label: 'State/Province',
    category: 'common',
    required: true,
    type: 'string',
    description: 'State or province where facility is located'
  },
  {
    name: 'facility_location_county_parish',
    label: 'County/Parish',
    category: 'common',
    required: true,
    type: 'string',
    description: 'County or parish where facility is located'
  },
  {
    name: 'naics_code',
    label: 'NAICS Code',
    category: 'common',
    required: true,
    type: 'string',
    description: 'North American Industry Classification System code'
  },
  {
    name: 'sector',
    label: 'Sector',
    category: 'common',
    required: true,
    type: 'string',
    description: 'Industry sector classification'
  },
  {
    name: 'emissions_CO2e_metric_tons',
    label: 'Total CO2e Emissions (metric tons)',
    category: 'common',
    required: true,
    type: 'number',
    description: 'Total CO2 equivalent emissions in metric tons'
  },
  {
    name: 'emissions_reported_date',
    label: 'Emissions Reported Date',
    category: 'common',
    required: true,
    type: 'date',
    description: 'Date when emissions data was reported'
  },
  {
    name: 'methodology_reference',
    label: 'Methodology Reference',
    category: 'common',
    required: false,
    type: 'string',
    description: 'Reference to methodology used for emissions calculation'
  },
  {
    name: 'verification_status',
    label: 'Verification Status',
    category: 'common',
    required: false,
    type: 'string',
    description: 'Status of data verification'
  },

  // EPA / GHGRP Fields
  {
    name: 'ghgrp_facility_id',
    label: 'GHGRP Facility ID',
    category: 'epa',
    required: false,
    type: 'string',
    description: 'EPA Greenhouse Gas Reporting Program facility ID'
  },
  {
    name: 'emissions_CO2_metric_tons',
    label: 'CO2 Emissions (metric tons)',
    category: 'epa',
    required: false,
    type: 'number',
    description: 'Direct CO2 emissions in metric tons'
  },
  {
    name: 'emissions_CH4_metric_tons',
    label: 'CH4 Emissions (metric tons)',
    category: 'epa',
    required: false,
    type: 'number',
    description: 'Direct CH4 emissions in metric tons'
  },
  {
    name: 'emissions_N2O_metric_tons',
    label: 'N2O Emissions (metric tons)',
    category: 'epa',
    required: false,
    type: 'number',
    description: 'Direct N2O emissions in metric tons'
  },
  {
    name: 'emissions_F_gases_CO2e_metric_tons',
    label: 'F-Gases CO2e (metric tons)',
    category: 'epa',
    required: false,
    type: 'number',
    description: 'Fluorinated gases CO2 equivalent emissions'
  },
  {
    name: 'unit_type',
    label: 'Unit Type',
    category: 'epa',
    required: false,
    type: 'string',
    description: 'Type of emission unit'
  },
  {
    name: 'fuel_type',
    label: 'Fuel Type',
    category: 'epa',
    required: false,
    type: 'string',
    description: 'Primary fuel type used'
  },

  // CDP Fields
  {
    name: 'scope1_emissions_CO2e_metric_tons',
    label: 'Scope 1 Emissions CO2e (metric tons)',
    category: 'cdp',
    required: false,
    type: 'number',
    description: 'Direct emissions from owned or controlled sources'
  },
  {
    name: 'scope2_location_based_CO2e_metric_tons',
    label: 'Scope 2 Location-based CO2e (metric tons)',
    category: 'cdp',
    required: false,
    type: 'number',
    description: 'Indirect emissions from purchased energy (location-based)'
  },
  {
    name: 'scope2_market_based_CO2e_metric_tons',
    label: 'Scope 2 Market-based CO2e (metric tons)',
    category: 'cdp',
    required: false,
    type: 'number',
    description: 'Indirect emissions from purchased energy (market-based)'
  },
  {
    name: 'scope3_emissions_CO2e_metric_tons',
    label: 'Scope 3 Emissions CO2e (metric tons)',
    category: 'cdp',
    required: false,
    type: 'number',
    description: 'All other indirect emissions in the value chain'
  },
  {
    name: 'reporting_boundary_description',
    label: 'Reporting Boundary Description',
    category: 'cdp',
    required: false,
    type: 'string',
    description: 'Description of organizational and operational boundaries'
  },
  {
    name: 'year_on_year_change_percent',
    label: 'Year-on-Year Change (%)',
    category: 'cdp',
    required: false,
    type: 'number',
    description: 'Percentage change in emissions from previous year'
  },
  {
    name: 'emissions_intensity_metric_tons_per_unit',
    label: 'Emissions Intensity (tCO2e/unit)',
    category: 'cdp',
    required: false,
    type: 'number',
    description: 'Emissions per unit of production'
  },
  {
    name: 'emissions_reduction_target_year',
    label: 'Emissions Reduction Target Year',
    category: 'cdp',
    required: false,
    type: 'number',
    description: 'Target year for emissions reduction'
  },
  {
    name: 'emissions_reduction_target_percent',
    label: 'Emissions Reduction Target (%)',
    category: 'cdp',
    required: false,
    type: 'number',
    description: 'Percentage reduction target'
  },

  // LDEQ Fields
  {
    name: 'ldeq_report_id',
    label: 'LDEQ Report ID',
    category: 'ldeq',
    required: false,
    type: 'string',
    description: 'Louisiana Department of Environmental Quality report ID'
  },
  {
    name: 'criteria_pollutant_emissions_tons',
    label: 'Criteria Pollutant Emissions (tons)',
    category: 'ldeq',
    required: false,
    type: 'json',
    description: 'JSON object with NOx, SO2, VOC, PM10 emissions'
  },
  {
    name: 'parish',
    label: 'Parish',
    category: 'ldeq',
    required: false,
    type: 'string',
    description: 'Louisiana parish designation'
  },
  {
    name: 'inventory_revision_number',
    label: 'Inventory Revision Number',
    category: 'ldeq',
    required: false,
    type: 'number',
    description: 'Revision number of the emissions inventory'
  },

  // Power Company Specific Fields
  {
    name: 'electricity_generation_MWh',
    label: 'Electricity Generation (MWh)',
    category: 'power',
    required: false,
    type: 'number',
    description: 'Total electricity generated in megawatt-hours'
  },
  {
    name: 'plant_capacity_MW',
    label: 'Plant Capacity (MW)',
    category: 'power',
    required: false,
    type: 'number',
    description: 'Total plant capacity in megawatts'
  },
  {
    name: 'plant_load_factor_percent',
    label: 'Plant Load Factor (%)',
    category: 'power',
    required: false,
    type: 'number',
    description: 'Percentage of time plant operates at full capacity'
  },
  {
    name: 'fuel_consumed_metric_tons',
    label: 'Fuel Consumed (metric tons)',
    category: 'power',
    required: false,
    type: 'number',
    description: 'Total fuel consumed in metric tons'
  },
  {
    name: 'emissions_intensity_tCO2e_per_MWh',
    label: 'Emissions Intensity (tCO2e/MWh)',
    category: 'power',
    required: false,
    type: 'number',
    description: 'Emissions per megawatt-hour of generation'
  },
  {
    name: 'capture_co2_volume_metric_tons',
    label: 'CO2 Capture Volume (metric tons)',
    category: 'power',
    required: false,
    type: 'number',
    description: 'Volume of CO2 captured and stored'
  },
  {
    name: 'co2_storage_method',
    label: 'CO2 Storage Method',
    category: 'power',
    required: false,
    type: 'string',
    description: 'Method used for CO2 storage'
  },
  {
    name: 'renewable_generation_MWh',
    label: 'Renewable Generation (MWh)',
    category: 'power',
    required: false,
    type: 'number',
    description: 'Electricity generated from renewable sources'
  }
]

export const schemaCategories = [
  { key: 'common', label: 'Common Fields', color: 'blue' },
  { key: 'epa', label: 'EPA/GHGRP Fields', color: 'green' },
  { key: 'cdp', label: 'CDP Fields', color: 'purple' },
  { key: 'ldeq', label: 'LDEQ Fields', color: 'orange' },
  { key: 'power', label: 'Power Company Fields', color: 'red' }
]

export interface UploadHistoryItem {
  id: string
  fileName: string
  uploadDate: string
  status: 'processing' | 'validated' | 'submitted' | 'error'
  recordCount: number
  agencies: ('epa' | 'cdp' | 'ldeq')[]
}

export const mockUploadHistory: UploadHistoryItem[] = [
  {
    id: '1',
    fileName: 'emissions_data_2023.csv',
    uploadDate: '2024-01-15',
    status: 'submitted',
    recordCount: 1250,
    agencies: ['epa', 'cdp']
  },
  {
    id: '2',
    fileName: 'facility_inventory_2023.csv',
    uploadDate: '2024-01-10',
    status: 'validated',
    recordCount: 89,
    agencies: ['ldeq']
  },
  {
    id: '3',
    fileName: 'emissions_q4_2023.csv',
    uploadDate: '2024-01-05',
    status: 'processing',
    recordCount: 0,
    agencies: []
  }
]
