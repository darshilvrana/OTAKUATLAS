"use client";

import { Lock, Mail, User, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth/client";
import { getSafeRedirectPath } from "@/lib/auth/redirects";
import { registerSchema } from "@/lib/validation/auth";
import { PrimaryButton } from "@/components/ui/button";
import { TextInput } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import type { AuthCapabilities } from "./auth-shell-card";

export interface RegisterFormProps {
  capabilities: AuthCapabilities;
  nextPath?: string;
}

export function RegisterForm({ capabilities, nextPath }: RegisterFormProps) {
  const router = useRouter();
  const { push } = useToast();
  const safeNext = getSafeRedirectPath(nextPath, "/account");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = registerSchema.safeParse({ name, email, password });
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        name: flattened.name?.[0],
        email: flattened.email?.[0],
        password: flattened.password?.[0],
      });
      return;
    }

    if (!capabilities.configured) {
      setFormError(
        "Registration is unavailable because authentication is not configured in this environment.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      // Strictly send only name, email, and password. Role/status are enforced server-side.
      const result = await authClient.signUp.email({
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
        callbackURL: safeNext,
      });

      if (result.error) {
        if (result.error.status === 429) {
          setFormError("Too many registration attempts. Please try again later.");
        } else {
          setFormError(
            "Unable to create account with those details. If you already registered, try signing in instead.",
          );
        }
        return;
      }

      push({
        title: "Account created",
        description: capabilities.emailDeliveryConfigured
          ? "Welcome to OtakuAtlas! Check your inbox to verify your email."
          : "Welcome to OtakuAtlas! Email verification delivery is not yet configured.",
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
        label="Display name"
        name="name"
        type="text"
        autoComplete="name"
        required
        placeholder="How should we greet you?"
        leftIcon={<User className="h-4 w-4" />}
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={fieldErrors.name}
        disabled={isSubmitting}
      />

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
        disabled={isSubmitting}
      />

      <TextInput
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        placeholder="Create a strong password"
        helperText="At least 10 characters with uppercase, lowercase, and a number."
        leftIcon={<Lock className="h-4 w-4" />}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={fieldErrors.password}
        disabled={isSubmitting}
      />

      <PrimaryButton
        type="submit"
        className="w-full"
        size="lg"
        isLoading={isSubmitting}
        disabled={!capabilities.configured}
        leftIcon={<UserPlus className="h-4 w-4" />}
      >
        Create optional account
      </PrimaryButton>

      <p className="text-center text-[11px] leading-relaxed text-text-muted">
        New accounts always start with standard member permissions. OtakuAtlas
        never requires registration to browse General discoveries.
      </p>
    </form>
  );
}
