"use client"

import { LayoutWrapper } from "@/components/layout-wrapper"
import { CompliancePage } from "@/components/company/CompliancePage"
import { AuthGuard } from "@/components/auth-guard"

function CompliancePageContent() {
  return (
    <LayoutWrapper activePage="compliance" title="Compliance Status">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <CompliancePage />
      </div>
    </LayoutWrapper>
  )
}

export default function CompliancePageRoute() {
  return (
    <AuthGuard requiredRole="company">
      <CompliancePageContent />
    </AuthGuard>
  )
}
