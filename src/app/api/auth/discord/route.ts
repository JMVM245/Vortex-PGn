import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { buildDiscordAuthorizeUrl, discordConfigured } from "@/lib/discord";
import { safeNextPath } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (!discordConfigured()) {
    return NextResponse.redirect(new URL("/login?error=discord_no_configurado", url.origin));
  }
  const next = safeNextPath(url.searchParams.get("next"));
  const state = randomBytes(24).toString("base64url");
  const jar = await cookies();
  const secure = process.env.NODE_ENV === "production";
  jar.set("vortex_oauth_state", state, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 600 });
  jar.set("vortex_oauth_next", next, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 600 });
  return NextResponse.redirect(buildDiscordAuthorizeUrl(state));
}
