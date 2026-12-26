import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { createCustomerSession, safeNextPath } from "@/lib/auth";
import { discordAvatarUrl, discordConfigured, exchangeDiscordCode, fetchDiscordProfile, type DiscordProfile } from "@/lib/discord";

export const dynamic = "force-dynamic";

function appBase(request: Request) {
  return (process.env.APP_URL ?? new URL(request.url).origin).replace(/\/+$/, "");
}

async function upsertDiscordUser(profile: DiscordProfile) {
  const name = (profile.global_name?.trim() || profile.username).slice(0, 120);
  const base = {
    name,
    discordUsername: profile.username.slice(0, 100),
    avatarUrl: discordAvatarUrl(profile),
  };
  const email = profile.email ? profile.email.trim().toLowerCase().slice(0, 191) : null;
  try {
    return await prisma.user.upsert({
      where: { discordId: profile.id },
      update: base,
      create: { ...base, discordId: profile.id, email, role: "CUSTOMER" },
      select: { id: true },
    });
  } catch {
    if (!email) return null;
    try {
      return await prisma.user.upsert({
        where: { discordId: profile.id },
        update: base,
        create: { ...base, discordId: profile.id, email: null, role: "CUSTOMER" },
        select: { id: true },
      });
    } catch {
      return null;
    }
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const base = appBase(request);
  const fail = (code: string) => NextResponse.redirect(`${base}/login?error=${code}`);

  if (!discordConfigured()) return fail("discord_no_configurado");
  if (url.searchParams.get("error")) return fail("discord_cancelado");

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const jar = await cookies();
  const expectedState = jar.get("vortex_oauth_state")?.value;
  const next = safeNextPath(jar.get("vortex_oauth_next")?.value);

  jar.set("vortex_oauth_state", "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
  jar.set("vortex_oauth_next", "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });

  if (!code || !state || !expectedState || state !== expectedState) return fail("discord_estado");

  try {
    const accessToken = await exchangeDiscordCode(code);
    const profile = await fetchDiscordProfile(accessToken);
    const user = await upsertDiscordUser(profile);
    if (!user) return fail("base_datos");
    await createCustomerSession(user.id);
    return NextResponse.redirect(`${base}${next}`);
  } catch (cause) {
    console.error("Discord OAuth error:", cause instanceof Error ? cause.message : cause);
    return fail("discord_fallo");
  }
}
