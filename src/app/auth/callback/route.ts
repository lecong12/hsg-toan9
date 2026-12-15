import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
function safeNext(value:string|null){return value&&value.startsWith("/")&&!value.startsWith("//")?value:"/practice";}
export async function GET(request:NextRequest){
 const code=request.nextUrl.searchParams.get("code");const next=safeNext(request.nextUrl.searchParams.get("next"));
 if(code){const supabase=await createSupabaseServerClient();const {error}=await supabase.auth.exchangeCodeForSession(code);if(!error)return NextResponse.redirect(new URL(next,request.url));}
 return NextResponse.redirect(new URL("/auth?verification=failed",request.url));
}
