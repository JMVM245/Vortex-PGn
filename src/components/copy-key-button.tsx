"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import { translator } from "@/lib/i18n/dictionaries";

export function CopyKeyButton({ code, locale = "es" }: { code: string; locale?: Locale }) {
  const t = translator(locale);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // El usuario puede seleccionar la key manualmente.
    }
  }

  return (
    <button type="button" className="copy-button" onClick={copy} aria-label={t("common.copyKey")}>
      {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? t("common.copied") : t("common.copy")}
    </button>
  );
}
