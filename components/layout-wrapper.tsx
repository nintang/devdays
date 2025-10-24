"use client"

import * as React from "react"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar"

interface LayoutWrapperProps {
  activePage: string
  title: string
  children: React.ReactNode
  headerActions?: React.ReactNode
  breadcrumbs?: Array<{
    label: string
    href?: string
  }>
}

export function LayoutWrapper({ activePage, title, children, headerActions, breadcrumbs }: LayoutWrapperProps) {
  // Use defaultOpen which the SidebarProvider will use for initial state
  // The SidebarProvider internally handles cookie persistence
  return (
    <SidebarProvider
      defaultOpen={true}
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar variant="inset" activePage={activePage} />
      <SidebarInset className="flex flex-col h-screen">
        <SiteHeader title={title} headerActions={headerActions} breadcrumbs={breadcrumbs} />
        <div className="flex flex-1 flex-col overflow-auto min-h-0">
          <div className="@container/main flex flex-1 flex-col min-h-0">
            {children}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}

