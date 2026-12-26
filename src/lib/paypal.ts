import { products } from "@/lib/products";

const paypalBase = process.env.PAYPAL_MODE === "live"
  ? "https://api-m.paypal.com"
  : "https://api-m.sandbox.paypal.com";

export function paypalReady() {
  return process.env.PAYPAL_CHECKOUT_ENABLED === "true" && Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET && process.env.APP_URL);
}

async function accessToken() {
  const id = process.env.PAYPAL_CLIENT_ID;
  const secret = process.env.PAYPAL_CLIENT_SECRET;
  if (!id || !secret) throw new Error("PAYPAL_NOT_CONFIGURED");

  const response = await fetch(`${paypalBase}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });
  const result = await response.json();
  if (!response.ok || typeof result.access_token !== "string") throw new Error("PAYPAL_AUTH_FAILED");
  return result.access_token as string;
}

export async function paypalRequest(path: string, init: RequestInit = {}) {
  const token = await accessToken();
  const response = await fetch(`${paypalBase}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...init.headers },
    cache: "no-store",
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error("PAYPAL_REQUEST_FAILED");
  return result;
}

export function getPayableProduct(slug: string) {
  return products.find((product) => product.slug === slug);
}

export function paypalBaseUrl() {
  return paypalBase;
}

