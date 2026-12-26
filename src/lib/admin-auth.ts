import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const cookieName = "vortex_admin_session";
const lifetimeSeconds = 60 * 60 * 8;

function sessionSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("ADMIN_SESSION_SECRET must contain at least 32 characters.");
  return secret;
}

function signature(expiresAt: string) {
  return createHmac("sha256", sessionSecret()).update(expiresAt).digest("hex");
}

export function verifyAdminPassword(candidate: string) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < 16) return false;
  const provided = Buffer.from(candidate);
  const expected = Buffer.from(password);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

export async function createAdminSession() {
  const expiresAt = String(Math.floor(Date.now() / 1000) + lifetimeSeconds);
  const jar = await cookies();
  jar.set(cookieName, `${expiresAt}.${signature(expiresAt)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: lifetimeSeconds,
  });
}

export async function hasAdminSession() {
  const jar = await cookies();
  const value = jar.get(cookieName)?.value;
  if (!value) return false;
  const [expiresAt, supplied, extra] = value.split(".");
  if (!expiresAt || !supplied || extra || !/^\d+$/.test(expiresAt) || Number(expiresAt) < Math.floor(Date.now() / 1000)) return false;
  try {
    const expected = Buffer.from(signature(expiresAt), "hex");
    const received = Buffer.from(supplied, "hex");
    return expected.length === received.length && timingSafeEqual(expected, received);
  } catch {
    return false;
  }
}

export async function clearAdminSession() {
  const jar = await cookies();
  jar.set(cookieName, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 0 });
}
