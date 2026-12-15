import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function safeNext(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/practice";
}

function getPublicOrigin(request: NextRequest) {
  // Render may expose its internal localhost:10000 URL to the Next.js route.
  // Always use the public production origin for OAuth callback redirects.
  const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configuredOrigin) return configuredOrigin.replace(/\/+$/, "");
  if (process.env.NODE_ENV === "production") return "https://hsg-toan9.onrender.com";
  return request.nextUrl.origin;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  const publicOrigin = getPublicOrigin(request);

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, publicOrigin));
  }

  return NextResponse.redirect(new URL("/auth?verification=failed", publicOrigin));
}
