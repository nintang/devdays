"use client"

import { LayoutWrapper } from "@/components/layout-wrapper"
import { AuthGuard } from "@/components/auth-guard"
import { ReportingWorkflow } from "@/components/company/reporting/ReportingWorkflow"

function ReportingContent() {
  return (
    <LayoutWrapper activePage="reporting" title="Data Reporting & Upload">
      <div className="flex flex-col gap-6 py-4 md:gap-8 md:py-6">
        <ReportingWorkflow />
      </div>
    </LayoutWrapper>
  )
}

export default function ReportingPage() {
  return (
    <AuthGuard requiredRole="company">
      <ReportingContent />
    </AuthGuard>
  )
}
