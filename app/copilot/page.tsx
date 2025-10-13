import { LayoutWrapper } from "@/components/layout-wrapper"

export default function Page() {
  return (
    <LayoutWrapper activePage="copilot" title="Copilot">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <div className="px-4 lg:px-6">
          <h1 className="text-3xl font-bold">Copilot</h1>
        </div>
      </div>
    </LayoutWrapper>
  )
}

