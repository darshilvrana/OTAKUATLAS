import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { DesignSystemShowcase } from "@/components/showcase/design-system-showcase";

/**
 * Development-only design system specimen page.
 * Strictly blocked in production builds/runtime so no specimen content is
 * ever served on the public OtakuAtlas website.
 */
export default function DevDesignSystemPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <AppShell>
      <DesignSystemShowcase />
    </AppShell>
  );
}
