import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { translator } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

export default async function PayPalCancelledPage() {
  const t = translator(await getLocale());
  return (
    <main>
      <SiteHeader />
      <section className="receipt-wrap">
        <article className="receipt-card receipt-error">
          <div className="section-kicker"><span /> {t("cancel.kicker")}</div>
          <h1>{t("cancel.title")}</h1>
          <p className="receipt-lede">{t("cancel.lede")}</p>
          <Link href="/catalogo" className="button-primary"><ArrowLeft size={15} /> {t("receipt.backCatalog")}</Link>
        </article>
      </section>
    </main>
  );
}
