import type { Metadata } from "next";
import Link from "next/link";
import { PackageCheck, ReceiptText } from "lucide-react";
import { AdminProductForm } from "@/components/admin-product-form";
import { AdminProductActions } from "@/components/admin-product-actions";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Administración" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  let rows: { id: string; name: string; slug: string; status: string; priceUsdCents: number; category: { name: string }; summary: string; description: string; framework: string }[] = [];
  let pendingOrders = 0;
  let databaseReady = true;
  try {
    [rows, pendingOrders] = await Promise.all([
      prisma.product.findMany({
        select: { id: true, name: true, slug: true, status: true, priceUsdCents: true, summary: true, description: true, framework: true, category: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.order.count({ where: { status: { in: ["PENDING", "PAYMENT_REVIEW"] } } }),
    ]);
  } catch {
    databaseReady = false;
  }

  return (
    <>
      <div className="admin-welcome">
        <div>
          <div className="section-kicker"><span /> VORTEX CONTROL</div>
          <h1>Panel de administración</h1>
          <p>Gestiona los recursos de la tienda, los pedidos y las keys de entrega.</p>
        </div>
        <div className="admin-welcome-stats">
          <div className="admin-count"><PackageCheck size={17} /><span><b>{rows.length}</b> productos en PostgreSQL</span></div>
          <Link href="/admin/pedidos?estado=PAYMENT_REVIEW" className="admin-count admin-count-link"><ReceiptText size={17} /><span><b>{pendingOrders}</b> pedidos por atender</span></Link>
        </div>
      </div>

      {!databaseReady && <div className="admin-warning" role="status">Conecta PostgreSQL y aplica la migración de Prisma para poder guardar recursos y atender pedidos.</div>}

      <AdminProductForm />

      <section className="admin-products">
        <div className="admin-form-heading">
          <div>
            <div className="section-kicker"><span /> CATÁLOGO</div>
            <h2>Productos guardados</h2>
          </div>
          <span className="admin-product-total">{rows.length} EN POSTGRESQL</span>
        </div>
        {rows.length ? (
          <div className="admin-table-wrap">
            <table>
              <thead><tr><th>RECURSO</th><th>CATEGORÍA</th><th>PRECIO</th><th>ESTADO</th><th>ACCIONES</th></tr></thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td><b>{row.name}</b><small>/{row.slug}</small></td>
                    <td>{row.category.name}</td>
                    <td>${(row.priceUsdCents / 100).toFixed(2)} USD</td>
                    <td><span className="draft-badge">{row.status}</span></td>
                    <td><AdminProductActions product={row} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="admin-empty">{databaseReady ? "Todavía no hay productos en PostgreSQL. Crea el primer borrador arriba." : "No se pudo leer PostgreSQL. Revisa DATABASE_URL y la migración."}</div>
        )}
      </section>
      <p className="admin-storage-note">Los borradores todavía no publican ni entregan ZIP. Las keys y entregas se gestionan en las secciones «Pedidos» y «Keys» del menú superior.</p>
    </>
  );
}
