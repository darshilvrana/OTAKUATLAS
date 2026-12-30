import type { Metadata } from "next";
import Link from "next/link";
import { AuthShellCard } from "@/components/auth/auth-shell-card";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import {
  getConfiguredOAuthProviders,
  isAuthConfigured,
  isEmailDeliveryConfigured,
} from "@/lib/config/env";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Request a password reset for your OtakuAtlas account.",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  const capabilities = {
    configured: isAuthConfigured(),
    emailDeliveryConfigured: isEmailDeliveryConfigured(),
    oauthProviders: getConfiguredOAuthProviders(),
  };

  return (
    <AuthShellCard
      eyebrow="Account Recovery"
      title="Reset your password"
      description="Enter your account email to request password recovery instructions."
      capabilities={capabilities}
      showEmailWarning
      footer={
        <Link
          href="/login"
          className="font-medium text-accent-cyan underline-offset-2 hover:underline"
        >
          Back to sign in
        </Link>
      }
    >
      <ForgotPasswordForm capabilities={capabilities} />
    </AuthShellCard>
  );
}
