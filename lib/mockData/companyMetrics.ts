export const companyMetrics = {
  currentYear: 2024,
  currentEmissions: 1450000,
  lastYearEmissions: 1620000,
  trendData: [
    { year: 2015, emissions: 2100000 },
    { year: 2016, emissions: 2050000 },
    { year: 2017, emissions: 2000000 },
    { year: 2018, emissions: 1950000 },
    { year: 2019, emissions: 1850000 },
    { year: 2020, emissions: 1750000 },
    { year: 2021, emissions: 1700000 },
    { year: 2022, emissions: 1650000 },
    { year: 2023, emissions: 1500000 },
  ],
  benchmark: {
    stateAvg: 1350000,
    industryAvg: 1600000,
  },
}

export const complianceDeadlines = [
  { 
    agency: "EPA", 
    type: "GHG Annual Report", 
    deadline: "2025-03-31",
    status: "upcoming" as const,
    priority: "high" as const
  },
  { 
    agency: "LDEQ", 
    type: "Air Emissions Inventory", 
    deadline: "2025-05-15",
    status: "upcoming" as const,
    priority: "medium" as const
  },
  { 
    agency: "CDP", 
    type: "Climate Disclosure", 
    deadline: "2025-07-30",
    status: "upcoming" as const,
    priority: "low" as const
  },
  { 
    agency: "SEC", 
    type: "Climate Risk Disclosure", 
    deadline: "2025-02-28",
    status: "upcoming" as const,
    priority: "high" as const
  },
]
