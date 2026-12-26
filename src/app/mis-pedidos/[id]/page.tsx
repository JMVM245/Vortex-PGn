import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CreditCard, PackageCheck, ReceiptText } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { OrderChat } from "@/components/order-chat";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildChatState, getActivePaymentMethods } from "@/lib/orders";
import { formatDateTime, formatUsd, getOrderStatusMeta, type OrderStatusValue } from "@/lib/order-constants";
import { translator } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = translator(await getLocale());
  return { title: t("order.metaTitle") };
}

export const dynamic = "force-dynamic";

export default async function OrderChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/mis-pedidos/${id}`);
  const locale = await getLocale();
  const t = translator(locale);

  const order = await prisma.order
    .findFirst({
      where: { id, userId: user.id },
      include: {
        items: { include: { product: { select: { slug: true, name: true } } } },
        messages: { orderBy: { createdAt: "asc" } },
        keys: {
          where: { status: { in: ["ASSIGNED", "CLAIMED", "REVOKED"] } },
          include: { product: { select: { name: true, slug: true } } },
          orderBy: { createdAt: "asc" },
        },
        paymentMethod: { select: { id: true, name: true } },
      },
    })
    .catch(() => null);
  if (!order) notFound();

  const methods = await getActivePaymentMethods().catch(() => []);
  const initial = buildChatState(order, methods);
  const meta = getOrderStatusMeta(locale, order.status as OrderStatusValue);
  const title = order.items.map((item) => item.productName).join(", ") || t("orders.fallback");
  const shortId = order.id.slice(-6).toUpperCase();

  return (
    <main>
      <SiteHeader />
      <div className="account-wrap">
        <Link href="/mis-pedidos" className="back-link"><ArrowLeft size={14} /> {t("order.back")}</Link>
        <div className="order-head">
          <div>
            <div className="section-kicker"><span /> {t("order.kicker", { id: shortId })}</div>
            <h1>{title}</h1>
            <p className="order-head-sub">{t("order.created", { date: formatDateTime(order.createdAt, locale) })}</p>
          </div>
          <span className={`status-badge status-badge-lg tone-${meta.tone}`}>{meta.label}</span>
        </div>

        <div className="order-layout">
          <OrderChat
            mode="customer"
            locale={locale}
            initial={initial}
            pollUrl={`/api/orders/${order.id}`}
            messagesUrl={`/api/orders/${order.id}/messages`}
            methodUrl={`/api/orders/${order.id}/payment-method`}
          />
          <aside className="order-side">
            <div className="order-side-card">
              <div className="section-kicker"><span /> {t("order.summary")}</div>
              <ul className="order-items">
                {order.items.map((item) => (
                  <li key={item.id}>
                    <span><b>{item.productName}</b><small>{t("order.quantity", { count: item.quantity })}</small></span>
                    <strong>{formatUsd(item.unitPrice * item.quantity)}</strong>
                  </li>
                ))}
              </ul>
              <div className="order-total"><span>{t("order.total")}</span><b>{formatUsd(order.total)}</b></div>
            </div>
            <div className="order-side-card">
              <div className="section-kicker"><span /> {t("order.payment")}</div>
              <p className="order-side-line"><CreditCard size={14} /> {order.paymentMethod ? order.paymentMethod.name : t("order.methodPending")}</p>
              <p className="order-side-line"><ReceiptText size={14} /> {t("orders.number", { id: shortId })}</p>
              {order.confirmedAt && <p className="order-side-line"><PackageCheck size={14} /> {t("order.confirmedAt", { date: formatDateTime(order.confirmedAt, locale) })}</p>}
              {order.status === "PAID" && <Link href="/mis-productos" className="button-primary order-side-button">{t("order.goProducts")}</Link>}
            </div>
            <p className="order-side-note">{t("order.sideNote")}</p>
          </aside>
        </div>
      </div>
    </main>
  );
}
