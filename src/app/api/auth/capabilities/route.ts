import { NextResponse } from "next/server";
import {
  getConfiguredOAuthProviders,
  isAuthConfigured,
  isEmailDeliveryConfigured,
} from "@/lib/config/env";

export const dynamic = "force-dynamic";

/**
 * Safe public capabilities probe allowing auth UI pages to show honest status
 * notices (e.g., unconfigured database/auth or email provider) without leaking
 * any secret or infrastructure values.
 */
export function GET() {
  return NextResponse.json({
    configured: isAuthConfigured(),
    emailPassword: true,
    emailDeliveryConfigured: isEmailDeliveryConfigured(),
    oauthProviders: getConfiguredOAuthProviders(),
  });
}
