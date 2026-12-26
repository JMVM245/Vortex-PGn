"use client";

import Link from "next/link";
import { Printer } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import { translator } from "@/lib/i18n/dictionaries";

export function ReceiptActions({ locale = "es" }: { locale?: Locale }) {
  const t = translator(locale);
  return <div className="receipt-actions"><button className="button-primary" onClick={() => window.print()} type="button"><Printer size={15} /> {t("receipt.print")}</button><Link href="/catalogo" className="button-outline">{t("receipt.backStore")}</Link></div>;
}
