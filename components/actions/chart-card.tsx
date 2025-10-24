"use client"

import { ChartAction } from "@/lib/types/actions"
import { ActionCardWrapper } from "./action-card-wrapper"
import { BarChart3 } from "lucide-react"
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import {
  Bar,
  BarChart,
  Line,
  LineChart,
  Area,
  AreaChart,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts"

interface ChartCardProps {
  action: ChartAction
  isActive?: boolean
  onDelete?: () => void
  onRetry?: () => void
  onClick?: () => void
}

export function ChartCard({
  action,
  isActive,
  onDelete,
  onRetry,
  onClick,
}: ChartCardProps) {
  const chartConfig = {
    value: {
      label: action.yAxisLabel || "Value",
      color: "hsl(var(--chart-1))",
    },
  } satisfies ChartConfig

  const renderChart = () => {
    console.log('ChartCard rendering:', {
      title: action.title,
      chartType: action.chartType,
      dataLength: action.data?.length,
      data: action.data,
      firstDataPoint: action.data?.[0]
    })

    if (!action.data || action.data.length === 0) {
      return (
        <div className="flex items-center justify-center h-[200px] text-sm text-muted-foreground">
          No data available
        </div>
      )
    }

    const commonProps = {
      data: action.data,
      margin: { top: 12, right: 18, left: 18, bottom: 10 },
    }

    switch (action.chartType) {
      case "bar":
        return (
          <ChartContainer config={chartConfig} className="h-[200px] w-full">
            <BarChart {...commonProps}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="label"
                className="text-xs"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
              />
              <YAxis
                className="text-xs"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={(value: number) => `${(value / 1_000_000).toFixed(1)}M`}
                width={56}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="value" fill="var(--color-value)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartContainer>
        )
      
      case "line":
        return (
          <ChartContainer config={chartConfig} className="h-[220px] w-full">
            <LineChart {...commonProps}>
              <CartesianGrid strokeDasharray="4 4" strokeOpacity={0.3} />
              <XAxis
                dataKey="label"
                className="text-xs"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
              />
              <YAxis
                className="text-xs"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={(value: number) => `${(value / 1_000_000).toFixed(1)}M`}
                domain={["dataMin", "dataMax"]}
                width={56}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value: number) => [
                      `${value.toLocaleString()} tons`,
                      action.yAxisLabel || "Value",
                    ]}
                  />
                }
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="var(--color-value)"
                strokeWidth={3}
                dot={{ fill: "var(--color-value)", r: 5 }}
                activeDot={{ r: 7 }}
              />
            </LineChart>
          </ChartContainer>
        )
      
      case "area":
        return (
          <ChartContainer config={chartConfig} className="h-[200px] w-full">
            <AreaChart {...commonProps}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="label"
                className="text-xs"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
              />
              <YAxis
                className="text-xs"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={(value: number) => `${(value / 1_000_000).toFixed(1)}M`}
                width={56}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area
                type="monotone"
                dataKey="value"
                stroke="var(--color-value)"
                fill="var(--color-value)"
                fillOpacity={0.2}
              />
            </AreaChart>
          </ChartContainer>
        )
      
      default:
        return <div className="text-sm text-muted-foreground">Unsupported chart type</div>
    }
  }

  return (
    <ActionCardWrapper
      title={action.title}
      description={action.description}
      status={action.status}
      timestamp={action.timestamp}
      onDelete={onDelete}
      onRetry={onRetry}
      isActive={isActive}
      onClick={onClick}
    >
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <BarChart3 className="h-4 w-4" />
          <span className="capitalize">{action.chartType} Chart</span>
        </div>
        {renderChart()}
        {action.description && (
          <p className="text-xs text-muted-foreground">{action.description}</p>
        )}
      </div>
    </ActionCardWrapper>
  )
}
