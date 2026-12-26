import type { Metadata } from "next";
import { AdminKeysManager, type AdminKeyProduct, type AdminKeyRow } from "@/components/admin-keys-manager";
import { prisma } from "@/lib/prisma";
import { syncAllCatalogProducts } from "@/lib/orders";

export const metadata: Metadata = { title: "Keys | Administración" };
export const dynamic = "force-dynamic";

export default async function AdminKeysPage() {
  let products: AdminKeyProduct[] = [];
  let keys: AdminKeyRow[] = [];
  let dbReady = true;
  try {
    await syncAllCatalogProducts().catch(() => undefined);
    const [productRows, keyRows] = await Promise.all([
      prisma.product.findMany({
        orderBy: { name: "asc" },
        select: { id: true, name: true, slug: true, keys: { select: { status: true } } },
      }),
      prisma.productKey.findMany({
        orderBy: { createdAt: "desc" },
        take: 300,
        select: {
          id: true,
          code: true,
          status: true,
          createdAt: true,
          claimedAt: true,
          product: { select: { name: true } },
          order: { select: { id: true, user: { select: { name: true, discordUsername: true } } } },
        },
      }),
    ]);
    products = productRows.map((product) => {
      const counts: Record<string, number> = { AVAILABLE: 0, ASSIGNED: 0, CLAIMED: 0, REVOKED: 0 };
      for (const key of product.keys) counts[key.status] = (counts[key.status] ?? 0) + 1;
      return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        available: counts.AVAILABLE,
        assigned: counts.ASSIGNED,
        claimed: counts.CLAIMED,
        revoked: counts.REVOKED,
        total: product.keys.length,
      };
    });
    keys = keyRows.map((key) => ({
      id: key.id,
      code: key.code,
      productName: key.product.name,
      status: key.status as AdminKeyRow["status"],
      orderId: key.order?.id ?? null,
      customer: key.order ? (key.order.user.discordUsername ? `@${key.order.user.discordUsername}` : key.order.user.name) : null,
      createdAt: key.createdAt.toISOString(),
      claimedAt: key.claimedAt?.toISOString() ?? null,
    }));
  } catch {
    dbReady = false;
  }

  return (
    <>
      <div className="admin-welcome">
        <div>
          <div className="section-kicker"><span /> ENTREGAS</div>
          <h1>Keys de productos</h1>
          <p>Cada producto confirmado recibe una key. Aquí administras el stock, las keys entregadas y las reclamadas.</p>
        </div>
        <div className="admin-count"><span><b>{products.reduce((sum, product) => sum + product.available, 0)}</b> keys disponibles en stock</span></div>
      </div>
      {!dbReady && <div className="admin-warning" role="status">No se pudo leer PostgreSQL. Revisa DATABASE_URL y aplica las migraciones de Prisma.</div>}
      <AdminKeysManager products={products} keys={keys} />
    </>
  );
}
