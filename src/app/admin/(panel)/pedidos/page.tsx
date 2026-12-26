import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Paperclip, ReceiptText } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ORDER_STATUS_META, formatDateTime, formatUsd, type OrderStatusValue } from "@/lib/order-constants";
import type { OrderStatus } from "@prisma/client";

export const metadata: Metadata = { title: "Pedidos | Administración" };
export const dynamic = "force-dynamic";

const statuses: OrderStatusValue[] = ["PENDING", "PAYMENT_REVIEW", "PAID", "CANCELLED", "FAILED", "REFUNDED"];

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { estado } = await searchParams;
  const activeStatus = statuses.includes(estado as OrderStatusValue) ? (estado as OrderStatusValue) : null;

  let orders: Awaited<ReturnType<typeof loadOrders>> = [];
  let counts: Record<string, number> = {};
  let total = 0;
  let dbReady = true;
  try {
    const [orderRows, grouped, allCount] = await Promise.all([
      loadOrders(activeStatus),
      prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.order.count(),
    ]);
    orders = orderRows;
    counts = Object.fromEntries(grouped.map((row) => [row.status, row._count._all]));
    total = allCount;
  } catch {
    dbReady = false;
  }

  return (
    <>
      <div className="admin-welcome">
        <div>
          <div className="section-kicker"><span /> PEDIDOS Y PAGOS</div>
          <h1>Pedidos</h1>
          <p>Revisa los comprobantes enviados por los clientes en el chat, confirma el pago y entrega la key.</p>
        </div>
        <div className="admin-count"><ReceiptText size={17} /><span><b>{counts.PAYMENT_REVIEW ?? 0}</b> comprobantes por revisar</span></div>
      </div>

      {!dbReady && <div className="admin-warning" role="status">No se pudo leer PostgreSQL. Revisa DATABASE_URL y aplica las migraciones de Prisma.</div>}

      <nav className="admin-status-tabs" aria-label="Filtrar pedidos por estado">
        <Link href="/admin/pedidos" className={activeStatus === null ? "admin-status-tab active" : "admin-status-tab"}>Todos <b>{total}</b></Link>
        {statuses.map((status) => (
          <Link key={status} href={`/admin/pedidos?estado=${status}`} className={activeStatus === status ? "admin-status-tab active" : "admin-status-tab"}>
            {ORDER_STATUS_META[status].label} <b>{counts[status] ?? 0}</b>
          </Link>
        ))}
      </nav>

      <section className="admin-products">
        <div className="admin-form-heading">
          <div>
            <div className="section-kicker"><span /> {activeStatus ? ORDER_STATUS_META[activeStatus].label.toUpperCase() : "TODOS LOS PEDIDOS"}</div>
            <h2>{orders.length} {orders.length === 1 ? "pedido" : "pedidos"}</h2>
          </div>
          <span className="admin-product-total">MÁS RECIENTES PRIMERO</span>
        </div>
        {orders.length === 0 ? (
          <div className="admin-empty">{dbReady ? "No hay pedidos con este filtro. Cuando un cliente compre, su pedido y su chat aparecerán aquí." : "No se pudo leer PostgreSQL."}</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-orders-table">
              <thead>
                <tr><th>PEDIDO</th><th>CLIENTE</th><th>PRODUCTO</th><th>TOTAL</th><th>ESTADO</th><th>ÚLTIMO MENSAJE</th><th></th></tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const meta = ORDER_STATUS_META[order.status as OrderStatusValue];
                  const last = order.messages[0];
                  return (
                    <tr key={order.id} className={order.status === "PAYMENT_REVIEW" ? "row-attention" : undefined}>
                      <td><b>#{order.id.slice(-6).toUpperCase()}</b><small>{formatDateTime(order.createdAt)}</small></td>
                      <td><b>{order.user.name}</b><small>{order.user.discordUsername ? `@${order.user.discordUsername}` : "Sin usuario de Discord"}</small></td>
                      <td>{order.items.map((item) => item.productName).join(", ")}<small>{order._count.keys} {order._count.keys === 1 ? "key" : "keys"}</small></td>
                      <td>{formatUsd(order.total)}</td>
                      <td><span className={`status-badge tone-${meta.tone}`}>{meta.label}</span></td>
                      <td className="admin-last-message">
                        {last ? (
                          <>
                            {last.attachmentKey && <Paperclip size={12} />}
                            <span>{last.sender === "ADMIN" ? "Soporte: " : last.sender === "CUSTOMER" ? "Cliente: " : ""}{last.body.replace(/\s+/g, " ").slice(0, 70)}</span>
                          </>
                        ) : <small>—</small>}
                      </td>
                      <td><Link href={`/admin/pedidos/${order.id}`} className="copy-button">Abrir chat <ArrowUpRight size={13} /></Link></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

async function loadOrders(status: OrderStatusValue | null) {
  return prisma.order.findMany({
    where: status ? { status: status as OrderStatus } : undefined,
    orderBy: { updatedAt: "desc" },
    take: 100,
    select: {
      id: true,
      status: true,
      total: true,
      createdAt: true,
      updatedAt: true,
      user: { select: { name: true, discordUsername: true } },
      items: { select: { productName: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1, select: { sender: true, body: true, attachmentKey: true } },
      _count: { select: { keys: true } },
    },
  });
}
