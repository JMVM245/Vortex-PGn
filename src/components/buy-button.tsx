"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, LoaderCircle } from "lucide-react";
import { DiscordIcon } from "@/components/discord-icon";
import type { Locale } from "@/lib/i18n/config";
import { translator } from "@/lib/i18n/dictionaries";

export function BuyButton({ slug, loggedIn, locale }: { slug: string; loggedIn: boolean; locale: Locale }) {
  const router = useRouter();
  const t = translator(locale);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function startOrder() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      const result = await response.json().catch(() => ({}));
      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent(`/catalogo/${slug}`)}`);
        return;
      }
      if (!response.ok || typeof result.orderId !== "string") {
        throw new Error(typeof result.error === "string" && result.error ? result.error : t("buy.error"));
      }
      router.push(`/mis-pedidos/${result.orderId}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("buy.error"));
      setBusy(false);
    }
  }

  if (!loggedIn) {
    return (
      <div className="paypal-checkout">
        <Link className="button-primary purchase-button discord-purchase" href={`/login?next=${encodeURIComponent(`/catalogo/${slug}`)}`}>
          <DiscordIcon size={17} /> {t("buy.login")}
        </Link>
        <p className="checkout-note">{t("buy.loginNote")}</p>
      </div>
    );
  }

  return (
    <div className="paypal-checkout">
      <button className="button-primary purchase-button" disabled={busy} onClick={startOrder} type="button">
        {busy ? <><LoaderCircle size={15} className="spin" /> {t("buy.opening")}</> : <>{t("buy.buyNow")} <ArrowUpRight size={15} /></>}
      </button>
      <p className="checkout-note">{t("buy.note")}</p>
      {error && <p className="checkout-error" role="alert">{error}</p>}
    </div>
  );
}
