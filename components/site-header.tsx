import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { CircleHelp } from "lucide-react"

interface SiteHeaderProps {
  title?: string
  headerActions?: React.ReactNode
}

export function SiteHeader({ title = "Documents", headerActions }: SiteHeaderProps) {
  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 data-[orientation=vertical]:h-4"
        />
        <h1 className="text-base font-medium">{title}</h1>
        <div className="ml-auto flex items-center gap-2">
          {headerActions}
          <Button variant="ghost" size="sm">
            <CircleHelp className="h-4 w-4" />
            <span className="ml-2 hidden sm:inline">Help</span>
          </Button>
        </div>
      </div>
    </header>
  )
}
