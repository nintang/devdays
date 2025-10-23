import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CopilotDrawer } from "./CopilotDrawer"
import { ComplianceTimeline } from "./ComplianceTimeline"
import { CO2EmissionsChart } from "./CO2EmissionsChart"
import { complianceDeadlines } from "@/lib/mockData/companyMetrics"

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case "high":
      return "destructive"
    case "medium":
      return "secondary"
    case "low":
      return "outline"
    default:
      return "outline"
  }
}

export function CompliancePage() {
  return (
    <div className="space-y-6 px-4 lg:px-6">
      <div>
        <h1 className="text-2xl font-bold">Compliance Status</h1>
        <p className="text-muted-foreground">Track your regulatory reporting deadlines and compliance requirements.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {complianceDeadlines.map((deadline, i) => (
          <Card key={i}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{deadline.agency}</CardTitle>
                <Badge variant={getPriorityColor(deadline.priority)}>
                  {deadline.priority}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{deadline.type}</p>
              <p className="font-medium mt-1">Deadline: {deadline.deadline}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <CO2EmissionsChart />

      <ComplianceTimeline />

      <CopilotDrawer />
    </div>
  )
}
