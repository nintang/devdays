import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from "@/components/ui/line-charts-1"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts"

// Sample data for CO2 emissions over time
const emissionsData = [
  { month: "Jan 2023", production: 2450, capture: 120, net: 2330 },
  { month: "Feb 2023", production: 2380, capture: 135, net: 2245 },
  { month: "Mar 2023", production: 2520, capture: 145, net: 2375 },
  { month: "Apr 2023", production: 2410, capture: 160, net: 2250 },
  { month: "May 2023", production: 2580, capture: 175, net: 2405 },
  { month: "Jun 2023", production: 2460, capture: 190, net: 2270 },
  { month: "Jul 2023", production: 2620, capture: 205, net: 2415 },
  { month: "Aug 2023", production: 2480, capture: 220, net: 2260 },
  { month: "Sep 2023", production: 2550, capture: 235, net: 2315 },
  { month: "Oct 2023", production: 2490, capture: 250, net: 2240 },
  { month: "Nov 2023", production: 2360, capture: 265, net: 2095 },
  { month: "Dec 2023", production: 2420, capture: 280, net: 2140 },
  { month: "Jan 2024", production: 2380, capture: 295, net: 2085 },
  { month: "Feb 2024", production: 2310, capture: 310, net: 2000 },
  { month: "Mar 2024", production: 2450, capture: 325, net: 2125 },
  { month: "Apr 2024", production: 2390, capture: 340, net: 2050 },
  { month: "May 2024", production: 2510, capture: 355, net: 2155 },
  { month: "Jun 2024", production: 2440, capture: 370, net: 2070 },
  { month: "Jul 2024", production: 2480, capture: 385, net: 2095 },
  { month: "Aug 2024", production: 2410, capture: 400, net: 2010 },
  { month: "Sep 2024", production: 2350, capture: 415, net: 1935 },
  { month: "Oct 2024", production: 2290, capture: 430, net: 1860 },
  { month: "Nov 2024", production: 2220, capture: 445, net: 1775 },
  { month: "Dec 2024", production: 2180, capture: 460, net: 1720 },
]

const chartConfig = {
  production: {
    label: "CO2 Production",
    color: "var(--color-chart-1)",
  },
  capture: {
    label: "CO2 Capture",
    color: "var(--color-chart-2)",
  },
  net: {
    label: "Net Emissions",
    color: "var(--color-chart-3)",
  },
}

export function CO2EmissionsChart() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>CO2 Emissions Trends</CardTitle>
        <p className="text-sm text-muted-foreground">
          Comparison of CO2 production, capture, and net emissions over time
        </p>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[400px] w-full">
          <LineChart data={emissionsData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="month" 
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis 
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => `${value.toLocaleString()} tCO2`}
            />
            <ChartTooltip 
              content={<ChartTooltipContent 
                formatter={(value, name) => [`${value.toLocaleString()} tCO2`, name]}
              />} 
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Line 
              type="monotone" 
              dataKey="production" 
              stroke="var(--color-chart-1)" 
              strokeWidth={2}
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
            />
            <Line 
              type="monotone" 
              dataKey="capture" 
              stroke="var(--color-chart-2)" 
              strokeWidth={2}
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
            />
            <Line 
              type="monotone" 
              dataKey="net" 
              stroke="var(--color-chart-3)" 
              strokeWidth={3}
              strokeDasharray="5 5"
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
