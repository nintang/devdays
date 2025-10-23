import { Button } from "@/components/ui/button"
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Bot } from "lucide-react"

export function CopilotDrawer() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button className="fixed bottom-6 right-6 rounded-full h-12 w-12 shadow-lg bg-primary text-white">
          <Bot className="h-6 w-6" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[420px]">
        <SheetHeader>
          <SheetTitle>AI Compliance Copilot</SheetTitle>
        </SheetHeader>
        <div className="mt-4 space-y-3">
          <p className="text-sm text-muted-foreground">
            Ask questions about your reporting deadlines, regulations, or emission data.
          </p>
          <input
            className="w-full border rounded-md p-2 text-sm"
            placeholder="Ask something like 'What's due next month?'"
          />
          <Button className="w-full">Ask Copilot</Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
