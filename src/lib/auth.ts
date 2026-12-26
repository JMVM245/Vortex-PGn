import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

const cookieName = "vortex_session";
const lifetimeSeconds = 60 * 60 * 24 * 30;

function authSecret() {
  const secret = process.env.AUTH_SECRET;
  return secret && secret.length >= 32 ? secret : null;
}

function signature(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export type CustomerUser = {
  id: string;
  name: string;
  email: string | null;
  discordUsername: string | null;
  avatarUrl: string | null;
  role: string;
};

export function customerSessionReady() {
  return Boolean(authSecret());
}

export function sessionCookieName() {
  return cookieName;
}

export function readSessionUserId(value: string | undefined): string | null {
  const secret = authSecret();
  if (!value || !secret) return null;
  const [payload, supplied, extra] = value.split(".");
  if (!payload || !supplied || extra) return null;
  try {
    const expected = Buffer.from(signature(payload, secret));
    const received = Buffer.from(supplied);
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { uid?: unknown; exp?: unknown };
    if (typeof data.uid !== "string" || typeof data.exp !== "number" || data.exp < Math.floor(Date.now() / 1000)) return null;
    return data.uid;
  } catch {
    return null;
  }
}

export async function createCustomerSession(userId: string) {
  const secret = authSecret();
  if (!secret) throw new Error("AUTH_SECRET debe tener al menos 32 caracteres.");
  const expiresAt = Math.floor(Date.now() / 1000) + lifetimeSeconds;
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp: expiresAt })).toString("base64url");
  const jar = await cookies();
  jar.set(cookieName, `${payload}.${signature(payload, secret)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: lifetimeSeconds,
  });
}

export async function clearCustomerSession() {
  const jar = await cookies();
  jar.set(cookieName, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

const loadSessionUser = cache(async (): Promise<CustomerUser | null> => {
  const jar = await cookies();
  const userId = readSessionUserId(jar.get(cookieName)?.value);
  if (!userId) return null;
  try {
    return await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, discordUsername: true, avatarUrl: true, role: true },
    });
  } catch {
    return null;
  }
});

export async function getCurrentUser() {
  return loadSessionUser();
}

export function safeNextPath(value: string | null | undefined, fallback = "/mis-productos") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  return value;
}

export async function requireUser(nextPath: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}
