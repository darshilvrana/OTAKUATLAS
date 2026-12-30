import type { Metadata } from "next";
import Link from "next/link";
import { AuthShellCard } from "@/components/auth/auth-shell-card";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import {
  getConfiguredOAuthProviders,
  isAuthConfigured,
  isEmailDeliveryConfigured,
} from "@/lib/config/env";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Set new password",
  description: "Choose a new password for your OtakuAtlas account.",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  const capabilities = {
    configured: isAuthConfigured(),
    emailDeliveryConfigured: isEmailDeliveryConfigured(),
    oauthProviders: getConfiguredOAuthProviders(),
  };

  return (
    <AuthShellCard
      eyebrow="Account Recovery"
      title="Choose a new password"
      description="Setting a new password revokes existing active sessions across your devices."
      capabilities={capabilities}
      footer={
        <Link
          href="/login"
          className="font-medium text-accent-cyan underline-offset-2 hover:underline"
        >
          Back to sign in
        </Link>
      }
    >
      <ResetPasswordForm
        capabilities={capabilities}
        token={typeof params.token === "string" ? params.token : ""}
      />
    </AuthShellCard>
  );
}
