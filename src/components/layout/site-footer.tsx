import Link from "next/link";
import { FOOTER_COLUMNS } from "@/lib/config/navigation";
import { SITE_CONFIG } from "@/lib/config/site";
import { BrandLogo } from "./brand-logo";
import { PageContainer } from "./containers";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border-subtle bg-bg-secondary pb-[var(--oa-safe-bottom)]">
      <PageContainer className="py-12 sm:py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.5fr_repeat(3,1fr)]">
          <div className="max-w-sm space-y-3">
            <BrandLogo showTagline />
            <p className="text-sm leading-relaxed text-text-secondary">
              {SITE_CONFIG.description}
            </p>
            <p className="font-mono text-[11px] tracking-[0.12em] text-text-muted uppercase">
              General Discovery Edition · SFW Only
            </p>
          </div>

          {FOOTER_COLUMNS.map((column) => (
            <div key={column.title} className="space-y-3">
              <h3 className="font-display text-sm font-semibold text-text-primary">
                {column.title}
              </h3>
              <ul className="space-y-2.5 text-sm">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="-my-1 inline-flex min-h-[40px] items-center gap-2 py-1.5 text-text-secondary transition-colors hover:text-accent-cyan md:my-0 md:min-h-0 md:py-0.5"
                    >
                      <span>{link.label}</span>
                      {link.note && (
                        <span className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-text-muted">
                          {link.note}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-border-subtle pt-6 text-xs text-text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {year} {SITE_CONFIG.name}. All rights reserved.
          </p>
          <p>
            Discovery directory only — not a streaming, novel, or manga host.
          </p>
        </div>
      </PageContainer>
    </footer>
  );
}
