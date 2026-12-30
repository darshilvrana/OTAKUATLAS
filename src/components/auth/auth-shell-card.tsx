import { AlertTriangle, MailWarning, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import Link from "next/link";
import { PageContainer } from "@/components/layout/containers";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Card } from "@/components/ui/surface";
import { Badge } from "@/components/ui/feedback";

export interface AuthCapabilities {
  configured: boolean;
  emailDeliveryConfigured: boolean;
  oauthProviders: {
    google: boolean;
    discord: boolean;
  };
}

export interface AuthShellCardProps {
  eyebrow?: string;
  title: string;
  description: string;
  capabilities?: AuthCapabilities;
  showEmailWarning?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}

/**
 * Shared centered layout for optional authentication routes.
 * Strictly preserves Phase 1 design tokens and works seamlessly in dark/light themes.
 */
export function AuthShellCard({
  eyebrow = "Optional Account",
  title,
  description,
  capabilities,
  showEmailWarning = false,
  footer,
  children,
}: AuthShellCardProps) {
  return (
    <PageContainer className="py-10 sm:py-16">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex flex-col items-center space-y-3 text-center">
          <BrandLogo />
          <Badge variant="cyan" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
            {eyebrow}
          </Badge>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
              {title}
            </h1>
            <p className="text-sm leading-relaxed text-text-secondary">
              {description}
            </p>
          </div>
        </div>

        {capabilities && !capabilities.configured && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-lg border border-status-warning/40 bg-status-warning-soft px-4 py-3 text-xs leading-relaxed text-text-primary"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-status-warning"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-semibold">Authentication is not yet configured</p>
              <p className="text-text-secondary">
                Set <code className="font-mono text-[11px]">DATABASE_URL</code> and{" "}
                <code className="font-mono text-[11px]">AUTH_SECRET</code> in your
                server environment to enable live accounts. Public browsing across{" "}
                <Link
                  href="/explore"
                  className="font-medium text-accent-cyan underline-offset-2 hover:underline"
                >
                  OtakuAtlas
                </Link>{" "}
                remains available without signing in.
              </p>
            </div>
          </div>
        )}

        {capabilities?.configured &&
          showEmailWarning &&
          !capabilities.emailDeliveryConfigured && (
            <div
              role="status"
              className="flex items-start gap-3 rounded-lg border border-border-strong bg-surface-elevated px-4 py-3 text-xs leading-relaxed text-text-secondary"
            >
              <MailWarning
                className="mt-0.5 h-4 w-4 shrink-0 text-accent-gold"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="font-semibold text-text-primary">
                  Email delivery is not configured
                </p>
                <p>
                  No transactional email provider is connected in this environment,
                  so verification and password reset emails cannot be sent yet.
                </p>
              </div>
            </div>
          )}

        <Card className="border-border-strong/70 p-6 shadow-card sm:p-7">
          {children}
        </Card>

        {footer && (
          <div className="text-center text-sm text-text-secondary">{footer}</div>
        )}

        <p className="text-center text-xs text-text-muted">
          Accounts are optional.{" "}
          <Link
            href="/explore"
            className="text-text-secondary underline-offset-2 transition-colors hover:text-accent-cyan hover:underline"
          >
            Continue browsing as a guest
          </Link>
          .
        </p>
      </div>
    </PageContainer>
  );
}
