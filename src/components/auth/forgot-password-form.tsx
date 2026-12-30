"use client";

import { CheckCircle2, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth/client";
import { forgotPasswordSchema } from "@/lib/validation/auth";
import { PrimaryButton } from "@/components/ui/button";
import { TextInput } from "@/components/ui/input";
import type { AuthCapabilities } from "./auth-shell-card";

export interface ForgotPasswordFormProps {
  capabilities: AuthCapabilities;
}

export function ForgotPasswordForm({ capabilities }: ForgotPasswordFormProps) {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canSend =
    capabilities.configured && capabilities.emailDeliveryConfigured;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldError(undefined);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldError(parsed.error.flatten().fieldErrors.email?.[0]);
      return;
    }

    if (!canSend) {
      setFormError(
        "Password reset emails cannot be dispatched until authentication and an email delivery provider are configured.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await authClient.requestPasswordReset({
        email: parsed.data.email,
        redirectTo: "/reset-password",
      });
      if (result.error?.status === 429) {
        setFormError("Too many reset requests. Please try again later.");
        return;
      }
      // Generic response prevents account enumeration.
      setSubmitted(true);
    } catch {
      setFormError("Unable to process your request right now. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="space-y-3 text-center">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-accent-mint-soft text-accent-mint">
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
        </span>
        <h2 className="text-base font-semibold text-text-primary">
          Request received
        </h2>
        <p className="text-xs leading-relaxed text-text-secondary">
          If an account exists for that email address and a mail adapter is
          connected, instructions to reset your password will arrive shortly.
        </p>
      </div>
    );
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
        label="Email address"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        placeholder="you@example.com"
        leftIcon={<Mail className="h-4 w-4" />}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={fieldError}
        disabled={isSubmitting || !canSend}
      />

      <PrimaryButton
        type="submit"
        className="w-full"
        size="lg"
        isLoading={isSubmitting}
        disabled={!canSend}
      >
        Send reset link
      </PrimaryButton>
    </form>
  );
}
