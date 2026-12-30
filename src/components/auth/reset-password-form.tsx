"use client";

import { CheckCircle2, KeyRound, Lock } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth/client";
import { resetPasswordSchema } from "@/lib/validation/auth";
import { PrimaryButton } from "@/components/ui/button";
import { TextInput } from "@/components/ui/input";
import type { AuthCapabilities } from "./auth-shell-card";

export interface ResetPasswordFormProps {
  capabilities: AuthCapabilities;
  token?: string;
}

export function ResetPasswordForm({
  capabilities,
  token = "",
}: ResetPasswordFormProps) {
  const [newPassword, setNewPassword] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!token) {
    return (
      <div className="space-y-3 text-center">
        <p className="text-sm font-medium text-text-primary">
          Reset token missing
        </p>
        <p className="text-xs leading-relaxed text-text-secondary">
          Open this page using the full link from your password reset email.
        </p>
        <Link
          href="/forgot-password"
          className="inline-flex h-10 items-center justify-center rounded-md border border-border px-4 text-xs font-medium text-text-primary transition hover:border-accent-cyan/70 hover:text-accent-cyan"
        >
          Request a new reset link
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="space-y-4 text-center">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-accent-mint-soft text-accent-mint">
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <p className="text-base font-semibold text-text-primary">
            Password updated
          </p>
          <p className="text-xs text-text-secondary">
            Your existing sessions were revoked. Sign in with your new password.
          </p>
        </div>
        <Link
          href="/login"
          className="inline-flex h-11 w-full items-center justify-center rounded-md bg-brand-primary px-4 text-sm font-medium text-text-on-brand transition hover:bg-brand-primary-hover"
        >
          Go to sign in
        </Link>
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldError(undefined);

    const parsed = resetPasswordSchema.safeParse({ token, newPassword });
    if (!parsed.success) {
      const errors = parsed.error.flatten().fieldErrors;
      setFieldError(errors.newPassword?.[0]);
      if (!errors.newPassword?.[0] && errors.token?.[0]) {
        setFormError(errors.token[0]);
      }
      return;
    }

    if (!capabilities.configured) {
      setFormError("Authentication is not configured in this environment.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await authClient.resetPassword({
        token: parsed.data.token,
        newPassword: parsed.data.newPassword,
      });
      if (result.error) {
        setFormError(
          "This reset link is invalid or expired. Request a new password reset email.",
        );
        return;
      }
      setDone(true);
    } catch {
      setFormError("Unable to update your password right now. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {formError && (
        <div
          role="alert"
          className="rounded-md border border-status-error/40 bg-status-error-soft px-3.5 py-2.5 text-xs font-medium text-status-error"
        >
          {formError}
        </div>
      )}

      <TextInput
        label="New password"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        required
        placeholder="Enter a new strong password"
        helperText="At least 10 characters with uppercase, lowercase, and a number."
        leftIcon={<Lock className="h-4 w-4" />}
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        error={fieldError}
        disabled={isSubmitting || !capabilities.configured}
      />

      <PrimaryButton
        type="submit"
        className="w-full"
        size="lg"
        isLoading={isSubmitting}
        disabled={!capabilities.configured}
        leftIcon={<KeyRound className="h-4 w-4" />}
      >
        Set new password
      </PrimaryButton>
    </form>
  );
}
