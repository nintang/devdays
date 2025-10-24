"use client"

import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Bar, BarChart, ResponsiveContainer } from "recharts"
import { CtObservation } from "@/lib/types/climatetrace"

interface DiscrepancyChartProps {
  data: Array<{
    facility: string;
    companyEmissions: number;
    ctEmissions: number;
    delta: number;
    deltaPercent: number;
  }>;
  className?: string;
}

export function DiscrepancyChart({ data, className }: DiscrepancyChartProps) {
  const chartConfig = {
    company: {
      label: "Company Reported",
      color: "#3b82f6",
    },
    ct: {
      label: "Climate TRACE",
      color: "#10b981",
    },
    delta: {
      label: "Difference",
      color: "#f59e0b",
    },
  };

  return (
    <ChartContainer config={chartConfig} className={className}>
      <BarChart data={data}>
        <Bar dataKey="companyEmissions" fill="#3b82f6" name="Company Reported" />
        <Bar dataKey="ctEmissions" fill="#10b981" name="Climate TRACE" />
        <ChartTooltip content={<ChartTooltipContent />} />
      </BarChart>
    </ChartContainer>
  );
}
