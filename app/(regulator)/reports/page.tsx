"use client"

import { LayoutWrapper } from "@/components/layout-wrapper"
import { ReportsView } from "@/components/regulator"

function ReportsContent() {
  return (
    <LayoutWrapper 
      activePage="reports" 
      title="Reports"
      breadcrumbs={[
        { label: "Reports" }
      ]}
    >
      <div className="flex flex-1 w-full min-h-0 overflow-hidden">
        <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6 w-full">
          <ReportsView />
        </div>
      </div>
    </LayoutWrapper>
  )
}

export default function ReportsPage() {
  return <ReportsContent />
}
