import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Area, AreaChart, ResponsiveContainer } from "recharts"
import { companyMetrics } from "@/lib/mockData/companyMetrics"
import { ArrowUpRight, ArrowDownRight } from "lucide-react"
import { cn } from "@/lib/utils"

const chartConfig = {
  emissions: {
    label: "Emissions",
    color: "#0C7D68",
  },
}

export function CompanyDashboard() {
  const { currentEmissions, lastYearEmissions, trendData, benchmark } = companyMetrics
  const change = ((currentEmissions - lastYearEmissions) / lastYearEmissions) * 100

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      {/* Total Annual CO₂ */}
      <Card>
        <CardHeader>
          <CardTitle>Total Annual CO₂</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold">{currentEmissions.toLocaleString()} tCO₂e</p>
          <p className="text-sm text-muted-foreground">Last year: {lastYearEmissions.toLocaleString()}</p>
        </CardContent>
      </Card>

      {/* % Change YoY */}
      <Card>
        <CardHeader>
          <CardTitle>Change vs. Last Year</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center space-x-2">
          {change < 0 ? (
            <ArrowDownRight className="text-green-500" />
          ) : (
            <ArrowUpRight className="text-red-500" />
          )}
          <span className={cn("text-2xl font-semibold", change < 0 ? "text-green-600" : "text-red-600")}>
            {change.toFixed(1)}%
          </span>
        </CardContent>
      </Card>

      {/* Trend Chart */}
      <Card className="col-span-2">
        <CardHeader>
          <CardTitle>Emissions Trend (2015–2023)</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer config={chartConfig} className="h-[200px]">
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

      {/* Benchmark */}
      <Card>
        <CardHeader>
          <CardTitle>Benchmark Comparison</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-1 text-sm">
            <p>State avg: <b>{benchmark.stateAvg.toLocaleString()}</b></p>
            <p>Industry avg: <b>{benchmark.industryAvg.toLocaleString()}</b></p>
            <p>Your emissions: <b>{currentEmissions.toLocaleString()}</b></p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
