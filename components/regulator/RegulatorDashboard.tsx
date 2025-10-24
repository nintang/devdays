"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Area, AreaChart, Bar, BarChart, ResponsiveContainer } from "recharts"
import { VersionTag } from "./VersionTag"
import { GranularityToggle } from "./GranularityToggle"
import { CoverageNote } from "./CoverageNote"
import { fetchCtObservations, fetchCtProviders } from "@/lib/services/climatetrace"
import { CtObservation, CtProvider } from "@/lib/types/climatetrace"
import { TrendingUp, TrendingDown, CheckCircle, AlertTriangle, FileText, Calendar } from "lucide-react"

export function RegulatorDashboard() {
  const [observations, setObservations] = useState<CtObservation[]>([]);
  const [providers, setProviders] = useState<CtProvider[]>([]);
  const [selectedYear, setSelectedYear] = useState<number>(2024);
  const [selectedSector, setSelectedSector] = useState<string>("power");
  const [selectedProvider, setSelectedProvider] = useState<string>("all");
  const [granularity, setGranularity] = useState<"annual" | "monthly">("annual");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [selectedYear, selectedSector, selectedProvider, granularity]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [obsData, providerData] = await Promise.all([
        fetchCtObservations({
          sectors: [selectedSector],
          period_type: granularity,
          year: granularity === "annual" ? selectedYear : undefined,
          provider_id: selectedProvider !== "all" ? selectedProvider : undefined,
          limit: 1000
        }),
        fetchCtProviders()
      ]);
      setObservations(obsData);
      setProviders(providerData);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Calculate KPIs
  const totalReportedEmissions = observations
    .filter(obs => obs.gas === "CO2e-100" && obs.year === selectedYear)
    .reduce((sum, obs) => sum + obs.emissions_tons, 0);

  const verifiedCount = 12; // Mock data
  const unverifiedCount = 8; // Mock data
  const meanDiscrepancy = -2.3; // Mock data
  const reportsDue = 5; // Mock data

  // Prepare chart data
  const sectorBreakdownData = [
    { sector: "Power", reported: 15000000, trace: 14700000 },
    { sector: "Oil & Gas", reported: 8500000, trace: 8900000 },
    { sector: "Manufacturing", reported: 6200000, trace: 6000000 },
    { sector: "Transportation", reported: 4100000, trace: 4200000 }
  ];

  const trendData = [
    { year: 2021, emissions: 45000000 },
    { year: 2022, emissions: 47000000 },
    { year: 2023, emissions: 46000000 },
    { year: 2024, emissions: 44000000 }
  ];

  const chartConfig = {
    reported: {
      label: "Reported",
      color: "#3b82f6",
    },
    trace: {
      label: "Climate TRACE",
      color: "#10b981",
    },
    emissions: {
      label: "Emissions",
      color: "#0C7D68",
    },
  };

  return (
    <div className="space-y-6 px-4 md:px-6">
      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Reported Emissions</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {totalReportedEmissions.toLocaleString()} tCO₂e
            </div>
            <p className="text-xs text-muted-foreground">
              {selectedYear} data
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Verification Status</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {verifiedCount}/{verifiedCount + unverifiedCount}
            </div>
            <p className="text-xs text-muted-foreground">
              Verified facilities
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Mean Discrepancy</CardTitle>
            {meanDiscrepancy < 0 ? (
              <TrendingDown className="h-4 w-4 text-green-600" />
            ) : (
              <TrendingUp className="h-4 w-4 text-red-600" />
            )}
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${meanDiscrepancy < 0 ? "text-green-600" : "text-red-600"}`}>
              {meanDiscrepancy > 0 ? "+" : ""}{meanDiscrepancy.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">
              vs Climate TRACE
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Reports Due</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportsDue}</div>
            <p className="text-xs text-muted-foreground">
              This month
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Year:</label>
              <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
                <SelectTrigger className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2024">2024</SelectItem>
                  <SelectItem value="2023">2023</SelectItem>
                  <SelectItem value="2022">2022</SelectItem>
                  <SelectItem value="2021">2021</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Sector:</label>
              <Select value={selectedSector} onValueChange={setSelectedSector}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="power">Power</SelectItem>
                  <SelectItem value="oil_and_gas">Oil & Gas</SelectItem>
                  <SelectItem value="manufacturing">Manufacturing</SelectItem>
                  <SelectItem value="transportation">Transportation</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Provider:</label>
              <Select value={selectedProvider} onValueChange={setSelectedProvider}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Providers</SelectItem>
                  {providers.map(provider => (
                    <SelectItem key={provider.provider_id} value={provider.provider_id}>
                      {provider.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Period:</label>
              <GranularityToggle 
                value={granularity} 
                onValueChange={setGranularity}
              />
            </div>

            <div className="flex items-center gap-2">
              <VersionTag version="v4.0" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid gap-6 w-full md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Sector Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[300px]">
              <BarChart data={sectorBreakdownData}>
                <Bar dataKey="reported" fill="#3b82f6" name="Reported" />
                <Bar dataKey="trace" fill="#10b981" name="Climate TRACE" />
                <ChartTooltip content={<ChartTooltipContent />} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Emissions Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[300px]">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="fillEmissions" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0C7D68" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#0C7D68" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="emissions"
                  stroke="#0C7D68"
                  fillOpacity={1}
                  fill="url(#fillEmissions)"
                />
                <ChartTooltip content={<ChartTooltipContent />} />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      {/* Attribution Footer */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <VersionTag version="v4.0" />
              <span className="text-sm text-muted-foreground">
                Data © Climate TRACE, 
                <a 
                  href="https://climatetrace.org/terms" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline ml-1"
                >
                  CC BY 4.0
                </a>
              </span>
            </div>
            <CoverageNote sector={selectedSector} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
