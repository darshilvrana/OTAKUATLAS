"use client";

import { Lock, LogIn, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth/client";
import { getSafeRedirectPath } from "@/lib/auth/redirects";
import { loginSchema } from "@/lib/validation/auth";
import { OutlineButton, PrimaryButton } from "@/components/ui/button";
import { TextInput } from "@/components/ui/input";
import { Divider } from "@/components/ui/surface";
import { useToast } from "@/components/ui/toast";
import type { AuthCapabilities } from "./auth-shell-card";

export interface LoginFormProps {
  capabilities: AuthCapabilities;
  nextPath?: string;
}

export function LoginForm({ capabilities, nextPath }: LoginFormProps) {
  const router = useRouter();
  const { push } = useToast();
  const safeNext = getSafeRedirectPath(nextPath, "/account");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "discord" | null>(
    null,
  );

  const hasOAuth =
    capabilities.oauthProviders.google || capabilities.oauthProviders.discord;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        email: flattened.email?.[0],
        password: flattened.password?.[0],
      });
      return;
    }

    if (!capabilities.configured) {
      setFormError(
        "Sign-in is currently unavailable because authentication is not configured in this environment.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await authClient.signIn.email({
        email: parsed.data.email,
        password: parsed.data.password,
        callbackURL: safeNext,
      });

      if (result.error) {
        // Generic non-enumerating error unless the account status blocks sign-in.
        const status = result.error.status;
        if (status === 429) {
          setFormError("Too many sign-in attempts. Please wait and try again.");
        } else if (status === 403) {
          setFormError("This account is currently not permitted to sign in.");
        } else {
          setFormError("Invalid email or password.");
        }
        return;
      }

      push({
        title: "Signed in",
        description: "Welcome back to OtakuAtlas.",
        variant: "success",
      });
      router.push(safeNext);
      router.refresh();
    } catch {
      setFormError("Unable to reach the authentication service. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleOAuth(provider: "google" | "discord") {
    if (!capabilities.configured) return;
    setFormError(null);
    setOauthLoading(provider);
    try {
      const result = await authClient.signIn.social({
        provider,
        callbackURL: safeNext,
      });
      if (result.error) {
        setFormError(`Unable to start ${provider} sign-in. Please try again.`);
        setOauthLoading(null);
      }
    } catch {
      setFormError(`Unable to start ${provider} sign-in. Please try again.`);
      setOauthLoading(null);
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
        error={fieldErrors.email}
        disabled={isSubmitting || Boolean(oauthLoading)}
      />

      <div className="space-y-1.5">
        <TextInput
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="Enter your password"
          leftIcon={<Lock className="h-4 w-4" />}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
          disabled={isSubmitting || Boolean(oauthLoading)}
        />
        <div className="flex justify-end">
          <Link
            href="/forgot-password"
            className="text-xs font-medium text-accent-cyan transition-colors hover:underline"
          >
            Forgot password?
          </Link>
        </div>
      </div>

      <PrimaryButton
        type="submit"
        className="w-full"
        size="lg"
        isLoading={isSubmitting}
        disabled={!capabilities.configured || Boolean(oauthLoading)}
        leftIcon={<LogIn className="h-4 w-4" />}
      >
        Sign in
      </PrimaryButton>

      {hasOAuth && (
        <div className="space-y-3 pt-2">
          <Divider label="Or continue with" />
          <div className="grid gap-2.5 sm:grid-cols-2">
            {capabilities.oauthProviders.google && (
              <OutlineButton
                type="button"
                className="w-full"
                isLoading={oauthLoading === "google"}
                disabled={isSubmitting || Boolean(oauthLoading)}
                onClick={() => handleOAuth("google")}
              >
                Google
              </OutlineButton>
            )}
            {capabilities.oauthProviders.discord && (
              <OutlineButton
                type="button"
                className="w-full"
                isLoading={oauthLoading === "discord"}
                disabled={isSubmitting || Boolean(oauthLoading)}
                onClick={() => handleOAuth("discord")}
              >
                Discord
              </OutlineButton>
            )}
          </div>
        </div>
      )}
    </form>
  );
}
