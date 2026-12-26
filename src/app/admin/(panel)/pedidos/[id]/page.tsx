import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarClock, CreditCard, Mail, MessageSquareText, ShieldCheck } from "lucide-react";
import { AdminOrderActions } from "@/components/admin-order-actions";
import { OrderChat } from "@/components/order-chat";
import { prisma } from "@/lib/prisma";
import { buildChatState, getActivePaymentMethods } from "@/lib/orders";
import { ORDER_STATUS_META, formatDateTime, formatUsd, type OrderStatusValue } from "@/lib/order-constants";

export const metadata: Metadata = { title: "Pedido | Administración" };
export const dynamic = "force-dynamic";

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await prisma.order
    .findUnique({
      where: { id },
      include: {
        user: { select: { name: true, discordUsername: true, discordId: true, email: true, avatarUrl: true } },
        items: {
          include: {
            product: { select: { id: true, name: true, slug: true } },
            keys: { select: { id: true, code: true, status: true } },
          },
        },
        messages: { orderBy: { createdAt: "asc" } },
        keys: {
          where: { status: { in: ["ASSIGNED", "CLAIMED", "REVOKED"] } },
          include: { product: { select: { name: true, slug: true } } },
          orderBy: { createdAt: "asc" },
        },
        paymentMethod: { select: { name: true, accountInfo: true } },
      },
    })
    .catch(() => null);
  if (!order) notFound();

  const methods = await getActivePaymentMethods().catch(() => []);
  const initial = buildChatState(order, methods);
  const meta = ORDER_STATUS_META[order.status as OrderStatusValue];
  const proofCount = order.messages.filter((message) => message.sender === "CUSTOMER" && message.attachmentKey).length;

  return (
    <>
      <Link href="/admin/pedidos" className="back-link"><ArrowLeft size={14} /> Volver a pedidos</Link>
      <div className="admin-welcome admin-order-head">
        <div>
          <div className="section-kicker"><span /> PEDIDO #{order.id.slice(-6).toUpperCase()}</div>
          <h1>{order.items.map((item) => item.productName).join(", ") || "Pedido"}</h1>
          <p>Creado el {formatDateTime(order.createdAt)} · Última actividad {formatDateTime(order.updatedAt)}</p>
        </div>
        <span className={`status-badge status-badge-lg tone-${meta.tone}`}>{meta.label}</span>
      </div>

      <AdminOrderActions orderId={order.id} status={order.status} />

      <div className="admin-order-grid">
        <div className="admin-order-info">
          <section className="admin-panel">
            <div className="section-kicker"><span /> CLIENTE</div>
            <div className="admin-customer">
              {order.user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={order.user.avatarUrl} alt="" className="user-avatar user-avatar-lg" referrerPolicy="no-referrer" />
              ) : (
                <span className="user-avatar user-avatar-lg user-avatar-fallback">{order.user.name.slice(0, 1).toUpperCase()}</span>
              )}
              <div>
                <b>{order.user.name}</b>
                <small>{order.user.discordUsername ? `@${order.user.discordUsername}` : "Sin usuario de Discord"}</small>
              </div>
            </div>
            <ul className="admin-info-list">
              <li><ShieldCheck size={14} /><span>Discord ID</span><code>{order.user.discordId ?? "—"}</code></li>
              <li><Mail size={14} /><span>Correo</span><b>{order.user.email ?? "No compartido"}</b></li>
            </ul>
          </section>

          <section className="admin-panel">
            <div className="section-kicker"><span /> PRODUCTOS Y KEYS</div>
            <ul className="admin-info-list admin-order-items">
              {order.items.map((item) => {
                const key = item.keys.find((candidate) => candidate.status !== "REVOKED");
                return (
                  <li key={item.id}>
                    <div>
                      <b>{item.productName}</b>
                      <small>Cantidad: {item.quantity} · {formatUsd(item.unitPrice * item.quantity)}</small>
                    </div>
                    <div className="admin-order-key">
                      {key ? (
                        <>
                          <code>{key.code}</code>
                          <span className={`key-status key-status-${key.status.toLowerCase()}`}>{key.status === "CLAIMED" ? "Reclamada" : key.status === "REVOKED" ? "Revocada" : "Entregada"}</span>
                        </>
                      ) : (
                        <span className="draft-badge">KEY PENDIENTE</span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="admin-panel">
            <div className="section-kicker"><span /> PAGO</div>
            <ul className="admin-info-list">
              <li><CreditCard size={14} /><span>Método elegido</span><b>{order.paymentMethod?.name ?? "El cliente aún no elige método"}</b></li>
              {order.paymentMethod && <li><MessageSquareText size={14} /><span>Datos mostrados</span><pre>{order.paymentMethod.accountInfo}</pre></li>}
              <li><ShieldCheck size={14} /><span>Comprobantes recibidos</span><b>{proofCount}</b></li>
              <li><CreditCard size={14} /><span>Total</span><b>{formatUsd(order.total)}</b></li>
              <li><CalendarClock size={14} /><span>Confirmado</span><b>{order.confirmedAt ? formatDateTime(order.confirmedAt) : "Pendiente"}</b></li>
              {order.cancelledAt && <li><CalendarClock size={14} /><span>Cancelado</span><b>{formatDateTime(order.cancelledAt)}</b></li>}
            </ul>
          </section>
        </div>

        <section className="admin-panel admin-order-chat-panel">
          <div className="admin-form-heading">
            <div>
              <div className="section-kicker"><span /> CONVERSACIÓN</div>
              <h2>Chat del pedido</h2>
            </div>
            <span className="admin-product-total">{order.messages.length} MENSAJES</span>
          </div>
          <OrderChat
            mode="admin"
            initial={initial}
            pollUrl={`/api/admin/orders/${order.id}`}
            messagesUrl={`/api/admin/orders/${order.id}/messages`}
          />
        </section>
      </div>
    </>
  );
}
