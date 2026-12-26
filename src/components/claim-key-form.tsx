"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, CheckCircle2, KeyRound, LoaderCircle } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import { translator } from "@/lib/i18n/dictionaries";

export function ClaimKeyForm({ locale }: { locale: Locale }) {
  const router = useRouter();
  const t = translator(locale);
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<{ text: string; orderId: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSuccess(null);
    try {
      const response = await fetch("/api/keys/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? t("claim.error"));
      setSuccess({
        text: result.alreadyClaimed
          ? t("claim.successAlready", { product: result.productName })
          : t("claim.successNew", { product: result.productName }),
        orderId: result.orderId,
      });
      setKey("");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("claim.error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="claim-card" onSubmit={submit}>
      <div className="claim-card-head">
        <span className="claim-icon"><KeyRound size={18} /></span>
        <div>
          <h2>{t("claim.title")}</h2>
          <p>{t("claim.desc")}</p>
        </div>
      </div>
      <div className="claim-input-row">
        <input
          value={key}
          onChange={(event) => setKey(event.target.value)}
          placeholder="VRTX-XXXXX-XXXXX-XXXXX-XXXXX"
          aria-label={t("claim.aria")}
          autoComplete="off"
          spellCheck={false}
          maxLength={120}
          required
        />
        <button className="button-primary" type="submit" disabled={busy || !key.trim()}>
          {busy ? <><LoaderCircle size={15} className="spin" /> {t("claim.busy")}</> : <>{t("claim.button")} <ArrowUpRight size={15} /></>}
        </button>
      </div>
      {error && <p className="checkout-error" role="alert">{error}</p>}
      {success && (
        <p className="admin-success claim-success">
          <CheckCircle2 size={15} /> {success.text}
          <Link href={`/mis-pedidos/${success.orderId}`} className="text-link">{t("claim.viewOrder")} <ArrowUpRight size={13} /></Link>
        </p>
      )}
    </form>
  );
}
