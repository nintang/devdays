import type { Metadata } from "next";
import { AuthGuard } from "@/components/auth-guard";

export const metadata: Metadata = {
  title: "Regulator Dashboard - Vera",
  description: "Regulator verification and compliance dashboard",
};

export default function RegulatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard requiredRole="regulator">
      {children}
    </AuthGuard>
  );
}
