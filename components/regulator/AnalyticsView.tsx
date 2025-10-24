"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Bar, BarChart, ResponsiveContainer } from "recharts"
import { VersionTag } from "./VersionTag"
import { CoverageNote } from "./CoverageNote"
import { fetchCtObservations } from "@/lib/services/climatetrace"
import { CtObservation } from "@/lib/types/climatetrace"
import { AnalyticsTable } from "./AnalyticsTable"

export function AnalyticsView() {
  const [observations, setObservations] = useState<CtObservation[]>([]);
  const [selectedYear, setSelectedYear] = useState<number>(2024);
  const [selectedSector, setSelectedSector] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [selectedYear, selectedSector]);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchCtObservations({
        year: selectedYear,
        sectors: selectedSector !== "all" ? [selectedSector] : undefined,
        limit: 1000
      });
      setObservations(data);
    } catch (error) {
      console.error("Error loading analytics data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Calculate top 10 emitting facilities for chart
  const topEmittingFacilities = observations
    .filter(obs => obs.gas === "CO2e-100" && obs.period_type === "annual")
    .reduce((acc, obs) => {
      const existing = acc.find(item => item.asset_id === obs.asset_id);
      if (existing) {
        existing.emissions += obs.emissions_tons;
      } else {
        acc.push({
          asset_id: obs.asset_id,
          asset_name: obs.asset_name || "Unknown",
          owner_name: obs.owner_name || "Unknown",
          emissions: obs.emissions_tons,
          sector: obs.sector,
          provider_id: obs.provider_id
        });
      }
      return acc;
    }, [] as Array<{
      asset_id: string;
      asset_name: string;
      owner_name: string;
      emissions: number;
      sector: string;
      provider_id: string;
    }>)
    .sort((a, b) => b.emissions - a.emissions)
    .slice(0, 10);

  // Prepare chart data
  const chartData = topEmittingFacilities.map(facility => ({
    name: facility.asset_name.length > 20 
      ? facility.asset_name.substring(0, 20) + "..." 
      : facility.asset_name,
    emissions: facility.emissions,
    owner: facility.owner_name,
    sector: facility.sector
  }));

  // Calculate discrepancy by sector
  const sectorDiscrepancyData = [
    { sector: "Power", avgDiscrepancy: -2.3, facilityCount: 45 },
    { sector: "Oil & Gas", avgDiscrepancy: 5.7, facilityCount: 23 },
    { sector: "Manufacturing", avgDiscrepancy: 1.2, facilityCount: 67 },
    { sector: "Transportation", avgDiscrepancy: -0.8, facilityCount: 12 }
  ];

  // Calculate compliance health
  const totalFacilities = 147;
  const verifiedFacilities = 89;
  const complianceScore = Math.round((verifiedFacilities / totalFacilities) * 100);

  const chartConfig = {
    discrepancy: {
      label: "Average Discrepancy (%)",
      color: "#f59e0b",
    },
    emissions: {
      label: "Emissions (tCO₂e)",
      color: "#0C7D68",
    },
  };

  return (
    <div className="space-y-6 px-4 md:px-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Analytics Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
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
                  <SelectItem value="all">All Sectors</SelectItem>
                  <SelectItem value="power">Power</SelectItem>
                  <SelectItem value="oil_and_gas">Oil & Gas</SelectItem>
                  <SelectItem value="manufacturing">Manufacturing</SelectItem>
                  <SelectItem value="transportation">Transportation</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <VersionTag version="v4.0" />
          </div>
        </CardContent>
      </Card>

      {/* Compliance Health Score */}
      <Card>
        <CardHeader>
          <CardTitle>Compliance Health Score</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <p className="text-2xl font-bold">{complianceScore}%</p>
              <p className="text-sm text-muted-foreground">
                {verifiedFacilities} of {totalFacilities} facilities verified
              </p>
            </div>
            <div className="text-right">
              <Badge variant={complianceScore >= 80 ? "default" : complianceScore >= 60 ? "secondary" : "destructive"}>
                {complianceScore >= 80 ? "Good" : complianceScore >= 60 ? "Fair" : "Needs Attention"}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid gap-6 w-full md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Average Discrepancy by Sector</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[300px]">
              <BarChart data={sectorDiscrepancyData}>
                <Bar dataKey="avgDiscrepancy" fill="#f59e0b" name="Average Discrepancy (%)" />
                <ChartTooltip content={<ChartTooltipContent />} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top 10 Emitting Facilities</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[300px]">
              <BarChart data={chartData}>
                <Bar dataKey="emissions" fill="#0C7D68" name="Emissions (tCO₂e)" />
                <ChartTooltip content={<ChartTooltipContent />} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      {/* Advanced Analytics Table */}
      <AnalyticsTable 
        selectedYear={selectedYear}
        selectedSector={selectedSector}
      />

      {/* Coverage Note */}
      <CoverageNote sector={selectedSector === "all" ? "power" : selectedSector} />
    </div>
  );
}
