import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShellCard } from "@/components/auth/auth-shell-card";
import { RegisterForm } from "@/components/auth/register-form";
import { getSafeRedirectPath } from "@/lib/auth/redirects";
import { getCurrentSession } from "@/lib/auth/session";
import {
  getConfiguredOAuthProviders,
  isAuthConfigured,
  isEmailDeliveryConfigured,
} from "@/lib/config/env";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create an optional OtakuAtlas General account.",
  robots: { index: false, follow: false },
};

export default async function RegisterPage({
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
      title="Create your account"
      description="Registration is completely optional — public discovery stays open to everyone."
      capabilities={capabilities}
      footer={
        <>
          Already have an account?{" "}
          <Link
            href={
              params.next
                ? `/login?next=${encodeURIComponent(safeNext)}`
                : "/login"
            }
            className="font-medium text-accent-cyan underline-offset-2 hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm capabilities={capabilities} nextPath={safeNext} />
    </AuthShellCard>
  );
}
