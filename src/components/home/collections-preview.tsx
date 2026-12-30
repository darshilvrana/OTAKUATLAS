import { ArrowUpRight, Layers } from "lucide-react";
import Link from "next/link";
import {
  PageContainer,
  SectionContainer,
} from "@/components/layout/containers";
import { Badge } from "@/components/ui/feedback";
import { SectionHeading } from "@/components/ui/surface";
import { COLLECTION_CONCEPTS } from "@/lib/data/home";
import { cn } from "@/lib/utils/cn";
import { ACCENT_STYLES } from "./accent-styles";
import { MotionReveal } from "./motion-primitives";

export function CollectionsPreview() {
  return (
    <SectionContainer
      id="collections"
      className="scroll-mt-20 border-t border-border-subtle bg-bg-secondary/45"
    >
      <PageContainer className="space-y-9">
        <MotionReveal>
          <SectionHeading
            eyebrow="Curated Guides"
            title="Curated Collections"
            description="Themed discovery guides linking directly to verified destinations across the directory — editorial selections, not traffic rankings."
          />
        </MotionReveal>

        <div className="grid gap-5 md:grid-cols-2">
          {COLLECTION_CONCEPTS.map((collection, idx) => {
            const accent = ACCENT_STYLES[collection.accent];
            return (
              <MotionReveal key={collection.id} delay={idx * 0.06}>
                <Link
                  href={collection.href}
                  className={cn(
                    "oa-gradient-card group relative flex h-full flex-col overflow-hidden rounded-xl border border-border-strong/65 p-5 shadow-subtle transition-all duration-200 active:scale-[0.99] sm:p-6 [@media(hover:hover)]:hover:-translate-y-0.5",
                    accent.borderHover,
                    accent.glowHover,
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.12em] uppercase",
                        accent.text,
                      )}
                    >
                      <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                      {collection.eyebrow}
                    </span>
                    <ArrowUpRight
                      className={cn(
                        "h-4 w-4 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5",
                        accent.text,
                      )}
                      aria-hidden="true"
                    />
                  </div>

                  <h3 className="mt-4 font-display text-xl font-semibold text-text-primary">
                    {collection.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-text-secondary">
                    {collection.description}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-1.5 border-t border-border-subtle pt-4">
                    {collection.focusTags.map((tag) => (
                      <Badge key={tag} variant="neutral">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </Link>
              </MotionReveal>
            );
          })}
        </div>
      </PageContainer>
    </SectionContainer>
  );
}
