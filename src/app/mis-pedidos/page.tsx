import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, MessageSquareText, PackageOpen, ReceiptText } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateTime, formatUsd, getOrderStatusMeta, type OrderStatusValue } from "@/lib/order-constants";
import { localizeSystemMessage, translator } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = translator(await getLocale());
  return { title: t("orders.metaTitle") };
}

export const dynamic = "force-dynamic";

async function loadOrders(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      status: true,
      total: true,
      createdAt: true,
      items: { select: { id: true, productName: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1, select: { body: true, sender: true } },
      keys: { select: { id: true, status: true } },
    },
  });
}

export default async function OrdersPage() {
  const user = await requireUser("/mis-pedidos");
  const locale = await getLocale();
  const t = translator(locale);
  let orders: Awaited<ReturnType<typeof loadOrders>> = [];
  let dbReady = true;
  try {
    orders = await loadOrders(user.id);
  } catch {
    dbReady = false;
  }

  return (
    <main>
      <SiteHeader />
      <div className="account-wrap">
        <div className="account-head">
          <div>
            <div className="section-kicker"><span /> {t("orders.kicker")}</div>
            <h1>{t("orders.title")}</h1>
            <p>{t("orders.lede")}</p>
          </div>
          <div className="account-head-actions">
            <Link href="/mis-productos" className="button-outline"><PackageOpen size={15} /> {t("orders.myProducts")}</Link>
            <Link href="/catalogo" className="button-primary">{t("orders.explore")} <ArrowUpRight size={15} /></Link>
          </div>
        </div>

        {!dbReady && <div className="admin-warning" role="status">{t("db.warning")}</div>}

        {orders.length === 0 ? (
          <div className="account-empty">
            <MessageSquareText size={24} />
            <h2>{t("orders.emptyTitle")}</h2>
            <p>{t("orders.emptyP")}</p>
            <Link href="/catalogo" className="button-primary">{t("orders.viewCatalog")} <ArrowUpRight size={15} /></Link>
          </div>
        ) : (
          <div className="orders-list">
            {orders.map((order) => {
              const meta = getOrderStatusMeta(locale, order.status as OrderStatusValue);
              const last = order.messages[0];
              const paidKeys = order.keys.filter((key) => key.status !== "REVOKED");
              const claimedKeys = paidKeys.filter((key) => key.status === "CLAIMED");
              return (
                <Link href={`/mis-pedidos/${order.id}`} key={order.id} className="order-row">
                  <span className="order-row-icon"><ReceiptText size={18} /></span>
                  <div className="order-row-main">
                    <div className="order-row-top">
                      <b>{order.items.map((item) => item.productName).join(", ") || t("orders.fallback")}</b>
                      <span className={`status-badge tone-${meta.tone}`}>{meta.label}</span>
                    </div>
                    <small>{t("orders.number", { id: order.id.slice(-6).toUpperCase() })} · {formatDateTime(order.createdAt, locale)}</small>
                    {last && <p>{last.sender === "SYSTEM" ? "" : last.sender === "ADMIN" ? `${t("orders.supportPrefix")} ` : `${t("orders.youPrefix")} `}{localizeSystemMessage(locale, last.body).replace(/\s+/g, " ").slice(0, 120)}</p>}
                  </div>
                  <div className="order-row-side">
                    <strong>{formatUsd(order.total)}</strong>
                    {paidKeys.length > 0 && <small>{t("orders.claimedKeys", { claimed: claimedKeys.length, total: paidKeys.length })}</small>}
                    <span>{t("orders.openChat")} <ArrowUpRight size={13} /></span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
