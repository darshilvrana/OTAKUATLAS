import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { isAuthConfigured } from "@/lib/config/env";

export default function GeneralLayout({ children }: { children: ReactNode }) {
  return <AppShell authConfigured={isAuthConfigured()}>{children}</AppShell>;
}
