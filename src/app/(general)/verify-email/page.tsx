import type { Metadata } from "next";
import Link from "next/link";
import { AuthShellCard } from "@/components/auth/auth-shell-card";
import { VerifyEmailPanel } from "@/components/auth/verify-email-panel";
import {
  getConfiguredOAuthProviders,
  isAuthConfigured,
  isEmailDeliveryConfigured,
} from "@/lib/config/env";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Verify email",
  description: "Confirm your email address for your OtakuAtlas account.",
  robots: { index: false, follow: false },
};

export default async function VerifyEmailPage({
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
      eyebrow="Verification"
      title="Email verification"
      description="Confirm ownership of the email address associated with your optional account."
      capabilities={capabilities}
      showEmailWarning
      footer={
        <Link
          href="/login"
          className="font-medium text-accent-cyan underline-offset-2 hover:underline"
        >
          Return to sign in
        </Link>
      }
    >
      <VerifyEmailPanel
        capabilities={capabilities}
        token={typeof params.token === "string" ? params.token : ""}
      />
    </AuthShellCard>
  );
}
