"use client";

import { CheckCircle2, MailCheck, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth/client";
import { LoadingState } from "@/components/ui/feedback";
import type { AuthCapabilities } from "./auth-shell-card";

export interface VerifyEmailPanelProps {
  capabilities: AuthCapabilities;
  token?: string;
}

type VerifyState =
  | { kind: "idle" }
  | { kind: "verifying" }
  | { kind: "verified" }
  | { kind: "error"; message: string };

export function VerifyEmailPanel({
  capabilities,
  token = "",
}: VerifyEmailPanelProps) {
  const [state, setState] = useState<VerifyState>(() =>
    token && capabilities.configured ? { kind: "verifying" } : { kind: "idle" },
  );

  useEffect(() => {
    if (!token || !capabilities.configured) return;

    let active = true;
    authClient
      .verifyEmail({ query: { token } })
      .then((result) => {
        if (!active) return;
        if (result.error) {
          setState({
            kind: "error",
            message:
              "This verification link is invalid or expired. Request a fresh link from your account settings once email delivery is enabled.",
          });
        } else {
          setState({ kind: "verified" });
        }
      })
      .catch(() => {
        if (!active) return;
        setState({
          kind: "error",
          message: "Unable to reach the verification service. Please try again.",
        });
      });

    return () => {
      active = false;
    };
  }, [token, capabilities.configured]);

  if (state.kind === "verifying") {
    return (
      <LoadingState
        title="Verifying email address..."
        description="Confirming your verification token securely with the server."
      />
    );
  }

  if (state.kind === "verified") {
    return (
      <div className="space-y-4 text-center">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-accent-mint-soft text-accent-mint">
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <p className="text-base font-semibold text-text-primary">
            Email verified
          </p>
          <p className="text-xs leading-relaxed text-text-secondary">
            Your email address has been confirmed.
          </p>
        </div>
        <Link
          href="/account"
          className="inline-flex h-11 w-full items-center justify-center rounded-md bg-brand-primary px-4 text-sm font-medium text-text-on-brand transition hover:bg-brand-primary-hover"
        >
          Open account settings
        </Link>
      </div>
    );
  }

  if (state.kind === "error") {
    return (
      <div className="space-y-4 text-center">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-status-error-soft text-status-error">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
        </span>
        <p className="text-xs leading-relaxed text-status-error">
          {state.message}
        </p>
        <Link
          href="/account"
          className="inline-flex h-10 items-center justify-center rounded-md border border-border px-4 text-xs font-medium text-text-primary transition hover:border-accent-cyan/70 hover:text-accent-cyan"
        >
          Return to account
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3 text-center">
      <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-accent-cyan-soft text-accent-cyan">
        <MailCheck className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="text-sm font-medium text-text-primary">
        Verification link required
      </p>
      <p className="text-xs leading-relaxed text-text-secondary">
        {capabilities.emailDeliveryConfigured
          ? "Open the full verification link sent to your inbox, or manage verification from your account settings."
          : "Email verification delivery is not configured in this environment yet. You can continue using OtakuAtlas normally without verification."}
      </p>
      <div className="pt-1">
        <Link
          href="/account"
          className="inline-flex h-10 items-center justify-center rounded-md border border-border px-4 text-xs font-medium text-text-primary transition hover:border-accent-cyan/70 hover:text-accent-cyan"
        >
          Go to account
        </Link>
      </div>
    </div>
  );
}
