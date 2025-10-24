"use client"

import { LayoutWrapper } from "@/components/layout-wrapper"
import { RegulatorDashboard } from "@/components/regulator/RegulatorDashboard"

function RegulatorDashboardContent() {
  return (
    <LayoutWrapper 
      activePage="regulator-dashboard" 
      title="Regulator Dashboard"
      breadcrumbs={[
        { label: "Regulator Dashboard" }
      ]}
    >
      <div className="flex flex-1 w-full min-h-0 overflow-hidden">
        <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6 w-full">
          <RegulatorDashboard />
        </div>
      </div>
    </LayoutWrapper>
  )
}

export default function RegulatorDashboardPage() {
  return <RegulatorDashboardContent />
}