import { CopilotDrawer } from "./CopilotDrawer"
import { ComplianceTimeline } from "./ComplianceTimeline"
import { CO2EmissionsChart } from "./CO2EmissionsChart"
import { ComplianceStats } from "./ComplianceStats"

export function CompliancePage() {
  return (
    <div className="space-y-6 px-4 lg:px-6">
      <ComplianceStats />

      <CO2EmissionsChart />

      <ComplianceTimeline />

      <CopilotDrawer />
    </div>
  )
}
