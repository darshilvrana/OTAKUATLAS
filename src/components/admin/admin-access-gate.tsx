"use client";

import { AlertTriangle, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Badge } from "@/components/ui/feedback";
import { Card } from "@/components/ui/surface";

export function AdminAccessGate({
  mode,
  role,
}: {
  mode: "unconfigured" | "forbidden";
  role?: string;
}) {
  const isForbidden = mode === "forbidden";

  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg-main px-4 py-12">
      <div className="w-full max-w-lg space-y-6">
        <div className="flex flex-col items-center space-y-3 text-center">
          <BrandLogo />
          <Badge variant={isForbidden ? "error" : "warning"}>
            {isForbidden ? "Access Denied (403)" : "Setup Required"}
          </Badge>
          <h1 className="font-display text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            {isForbidden
              ? "Administrator access required"
              : "Admin dashboard is not configured"}
          </h1>
        </div>

        <Card className="space-y-4 border-border-strong/70 p-6 shadow-card">
          <div className="flex items-start gap-3">
            {isForbidden ? (
              <ShieldAlert
                className="mt-0.5 h-5 w-5 shrink-0 text-status-error"
                aria-hidden="true"
              />
            ) : (
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-status-warning"
                aria-hidden="true"
              />
            )}
            <div className="space-y-1.5 text-sm leading-relaxed text-text-secondary">
              {isForbidden ? (
                <>
                  <p>
                    Your current role{" "}
                    {role ? (
                      <code className="font-mono text-xs text-text-primary">
                        {role}
                      </code>
                    ) : null}{" "}
                    does not grant permission to access OtakuAtlas administration.
                  </p>
                  <p className="text-xs text-text-muted">
                    Only active <strong>ADMIN</strong> and <strong>OWNER</strong>{" "}
                    accounts can view or mutate catalog records, taxonomy,
                    collections, editorial placements, and audit logs.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    To enable the OtakuAtlas Admin Studio, provision PostgreSQL,
                    apply Drizzle migrations (including{" "}
                    <code className="font-mono text-xs text-text-primary">
                      0002_admin_audit_logs.sql
                    </code>
                    ), and configure{" "}
                    <code className="font-mono text-xs text-text-primary">
                      DATABASE_URL
                    </code>{" "}
                    and{" "}
                    <code className="font-mono text-xs text-text-primary">
                      AUTH_SECRET
                    </code>{" "}
                    (32+ characters).
                  </p>
                  <p className="text-xs text-text-muted">
                    No fake catalog counts, sample audit logs, or bypass modes are
                    rendered here.
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center rounded-md bg-brand-primary px-4 text-sm font-medium text-text-on-brand transition hover:bg-brand-primary-hover md:h-10"
            >
              Return to OtakuAtlas
            </Link>
            <Link
              href="/account"
              className="inline-flex h-11 items-center justify-center rounded-md border border-border bg-surface-elevated px-4 text-sm font-medium text-text-primary transition hover:border-border-strong md:h-10"
            >
              Account settings
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
