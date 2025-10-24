"use client"

import { LayoutWrapper } from "@/components/layout-wrapper"
import { AnalyticsView } from "@/components/regulator"

function AnalyticsContent() {
  return (
    <LayoutWrapper 
      activePage="analytics" 
      title="Analytics"
      breadcrumbs={[
        { label: "Analytics" }
      ]}
    >
      <div className="flex flex-1 w-full min-h-0 overflow-hidden">
        <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6 w-full">
          <AnalyticsView />
        </div>
      </div>
    </LayoutWrapper>
  )
}

export default function AnalyticsPage() {
  return <AnalyticsContent />
}
