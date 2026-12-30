import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShellCard } from "@/components/auth/auth-shell-card";
import { LoginForm } from "@/components/auth/login-form";
import { getSafeRedirectPath } from "@/lib/auth/redirects";
import { getCurrentSession } from "@/lib/auth/session";
import {
  getConfiguredOAuthProviders,
  isAuthConfigured,
  isEmailDeliveryConfigured,
} from "@/lib/config/env";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your optional OtakuAtlas General account.",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const safeNext = getSafeRedirectPath(params.next, "/account");

  const session = await getCurrentSession();
  if (session) {
    redirect(safeNext);
  }

  const capabilities = {
    configured: isAuthConfigured(),
    emailDeliveryConfigured: isEmailDeliveryConfigured(),
    oauthProviders: getConfiguredOAuthProviders(),
  };

  return (
    <AuthShellCard
      title="Welcome back"
      description="Sign in to manage your optional OtakuAtlas account."
      capabilities={capabilities}
      footer={
        <>
          New to OtakuAtlas?{" "}
          <Link
            href={
              params.next
                ? `/register?next=${encodeURIComponent(safeNext)}`
                : "/register"
            }
            className="font-medium text-accent-cyan underline-offset-2 hover:underline"
          >
            Create an optional account
          </Link>
        </>
      }
    >
      <LoginForm capabilities={capabilities} nextPath={safeNext} />
    </AuthShellCard>
  );
}
