import Link from "next/link";
import { ArrowLeft, CircleCheck } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { ReceiptActions } from "@/components/receipt-actions";
import { paypalReady, paypalRequest, getPayableProduct } from "@/lib/paypal";
import { translator } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export default async function PayPalReceiptPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const locale = await getLocale();
  const t = translator(locale);
  let receipt: { id: string; productName: string; amount: string; email: string } | null = null;

  if (token && paypalReady() && /^[A-Za-z0-9-]{5,64}$/.test(token)) {
    try {
      let order = await paypalRequest(`/v2/checkout/orders/${encodeURIComponent(token)}`);
      if (order.status === "APPROVED") {
        order = await paypalRequest(`/v2/checkout/orders/${encodeURIComponent(token)}/capture`, { method: "POST", body: "{}" });
      }
      const unit = order.purchase_units?.[0];
      const capture = unit?.payments?.captures?.find((item: { status: string }) => item.status === "COMPLETED");
      const product = typeof unit?.custom_id === "string" ? getPayableProduct(unit.custom_id) : undefined;
      const value = capture?.amount?.value;
      const amountIsCorrect = typeof value === "string" && Math.round(Number(value) * 100) === Math.round((product?.price ?? -1) * 100);
      if (order.status === "COMPLETED" && capture?.id && product && capture.amount?.currency_code === "USD" && amountIsCorrect) {
        receipt = { id: capture.id, productName: product.name, amount: value, email: order.payer?.email_address ?? "" };
      }
    } catch {
      receipt = null;
    }
  }

  return (
    <main>
      <SiteHeader />
      <section className="receipt-wrap">
        {receipt ? (
          <article className="receipt-card">
            <div className="receipt-check"><CircleCheck size={25} /></div>
            <div className="section-kicker"><span /> {t("receipt.confirmedKicker")}</div>
            <h1>{t("receipt.thanks")}</h1>
            <p className="receipt-lede">{t("receipt.lede")}</p>
            <div className="receipt-details">
              <div><span>{t("receipt.resource")}</span><b>{receipt.productName}</b></div>
              <div><span>{t("receipt.amount")}</span><b>${receipt.amount} USD</b></div>
              <div><span>{t("receipt.ref")}</span><b>{receipt.id}</b></div>
              {receipt.email && <div><span>{t("receipt.email")}</span><b>{receipt.email}</b></div>}
            </div>
            <p className="receipt-note">{t("receipt.note")}</p>
            <ReceiptActions locale={locale} />
          </article>
        ) : (
          <article className="receipt-card receipt-error">
            <div className="section-kicker"><span /> {t("receipt.errorKicker")}</div>
            <h1>{t("receipt.errorTitle")}</h1>
            <p className="receipt-lede">{t("receipt.errorLede")}</p>
            <Link href="/catalogo" className="button-primary">{t("receipt.backStore")} <ArrowLeft size={15} /></Link>
          </article>
        )}
      </section>
    </main>
  );
}
