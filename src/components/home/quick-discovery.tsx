import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  PageContainer,
  SectionContainer,
} from "@/components/layout/containers";
import { Badge } from "@/components/ui/feedback";
import { SectionHeading } from "@/components/ui/surface";
import { QUICK_ADVENTURES } from "@/lib/data/home";
import { cn } from "@/lib/utils/cn";
import { ACCENT_STYLES } from "./accent-styles";
import { MotionReveal } from "./motion-primitives";

export function QuickDiscovery() {
  return (
    <SectionContainer id="adventures" className="relative scroll-mt-20">
      <PageContainer className="space-y-9">
        <MotionReveal>
          <SectionHeading
            eyebrow="Start Here"
            title="Choose Your Next Adventure"
            description="Find something worth exploring across four core entertainment realms."
          />
        </MotionReveal>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_ADVENTURES.map((item, idx) => {
            const accent = ACCENT_STYLES[item.accent];
            return (
              <MotionReveal key={item.id} delay={idx * 0.06} className="h-full">
                <Link
                  href={item.href}
                  className={cn(
                    "group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface-card shadow-subtle transition-all duration-250 ease-[var(--oa-ease-standard)] active:scale-[0.99] [@media(hover:hover)]:hover:-translate-y-1",
                    accent.borderHover,
                    accent.glowHover,
                  )}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-bg-secondary">
                    <Image
                      src={item.imageSrc}
                      alt={item.imageAlt}
                      fill
                      unoptimized
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-500 ease-[var(--oa-ease-emphasized)] group-hover:scale-[1.06]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface-card/90 via-transparent to-transparent"
                    />
                    <span
                      className={cn(
                        "absolute top-3 left-3 rounded-full border border-white/15 bg-bg-main/75 px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-[0.12em] uppercase backdrop-blur-md",
                        accent.text,
                      )}
                    >
                      {item.eyebrow}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-display text-xl font-semibold text-text-primary">
                      {item.title}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-text-secondary">
                      {item.description}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {item.highlights.map((tag) => (
                        <Badge key={tag} variant="neutral">
                          {tag}
                        </Badge>
                      ))}
                    </div>

                    <div
                      className={cn(
                        "mt-5 flex items-center justify-between border-t border-border-subtle pt-3.5 text-sm font-medium",
                        accent.text,
                      )}
                    >
                      <span>Discover {item.title}</span>
                      <ArrowUpRight
                        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </div>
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
