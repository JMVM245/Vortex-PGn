"use client";

import { useState } from "react";
import { ArrowUpRight, LoaderCircle } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import { translator } from "@/lib/i18n/dictionaries";

export function PayPalCheckoutButton({ slug, enabled, locale = "es" }: { slug: string; enabled: boolean; locale?: Locale }) {
  const t = translator(locale);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function startCheckout() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/paypal/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      const result = await response.json();
      if (!response.ok || typeof result.approvalUrl !== "string") throw new Error(result.error ?? t("paypal.error"));
      window.location.assign(result.approvalUrl);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("paypal.error"));
      setBusy(false);
    }
  }

  return <div className="paypal-checkout"><button className="button-primary purchase-button" disabled={busy || !enabled} onClick={startCheckout}>{busy ? <><LoaderCircle size={15} className="spin" /> {t("paypal.connecting")}</> : enabled ? <>{t("paypal.pay")} <ArrowUpRight size={15} /></> : t("paypal.notConfigured")}</button>{!enabled && <p className="checkout-note">{t("paypal.note")}</p>}{error && <p className="checkout-error" role="alert">{error}</p>}</div>;
}
