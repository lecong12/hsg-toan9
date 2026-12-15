import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function safeNext(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/practice";
}

function getPublicOrigin(request: NextRequest) {
  const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configuredOrigin) {
    try {
      const parsed = new URL(configuredOrigin);
      if (!["localhost", "127.0.0.1", "0.0.0.0"].includes(parsed.hostname)) return parsed.origin;
    } catch {
      // Ignore invalid configuration and use the production fallback.
    }
  }
  if (process.env.NODE_ENV === "production") return "https://hsg-toan9.onrender.com";
  return request.nextUrl.origin;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  const publicOrigin = getPublicOrigin(request);

  if (!code) {
    console.error("[auth/callback] Missing OAuth authorization code");
    return NextResponse.redirect(new URL("/auth?oauth_error=missing_code", publicOrigin));
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      // Log the provider/PKCE error on the server, without exposing tokens to the browser.
      console.error("[auth/callback] Code exchange failed:", error.message);
      return NextResponse.redirect(new URL("/auth?oauth_error=exchange_failed", publicOrigin));
    }

    if (!data.user || !data.session) {
      console.error("[auth/callback] Code exchange returned no user/session");
      return NextResponse.redirect(new URL("/auth?oauth_error=no_session", publicOrigin));
    }

    return NextResponse.redirect(new URL(next, publicOrigin));
  } catch (error) {
    console.error("[auth/callback] Unexpected callback error:", error);
    return NextResponse.redirect(new URL("/auth?oauth_error=callback_failed", publicOrigin));
  }
}
