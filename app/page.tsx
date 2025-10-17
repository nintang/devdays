import Link from "next/link";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { IconMessageChatbot, IconChartBar } from "@tabler/icons-react";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-8 bg-gradient-to-b from-background to-muted/20">
      <div className="max-w-5xl w-full space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
            Vera
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto mb-2">
            Verification, Emissions Reporting & Accountability
          </p>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Explore emissions data and get AI-powered insights for your facility management needs
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mt-12">
          <Link href="/copilot" className="group">
            <Card className="h-full transition-all duration-300 hover:shadow-lg hover:scale-[1.02] cursor-pointer border-2 hover:border-primary">
              <CardHeader>
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
                    <IconMessageChatbot className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle className="text-2xl">AI Copilot</CardTitle>
                </div>
                <CardDescription className="text-base">
                  Interactive AI assistant for emissions insights
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Chat with our AI to explore emissions data, analyze trends, 
                  research facilities, and get intelligent recommendations for 
                  verification and reporting.
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/dashboard" className="group">
            <Card className="h-full transition-all duration-300 hover:shadow-lg hover:scale-[1.02] cursor-pointer border-2 hover:border-primary">
              <CardHeader>
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
                    <IconChartBar className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle className="text-2xl">Dashboard</CardTitle>
                </div>
                <CardDescription className="text-base">
                  Visual analytics and facility data
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Access comprehensive facility data, emissions reports, and interactive 
                  visualizations. Filter by location, analyze trends, and export data for 
                  your reporting needs.
                </p>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </div>
  );
}
