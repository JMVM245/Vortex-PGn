import type { Metadata } from "next";
import { AdminPaymentMethods, type AdminPaymentMethod } from "@/components/admin-payment-methods";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Métodos de pago | Administración" };
export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  let methods: AdminPaymentMethod[] = [];
  let dbReady = true;
  try {
    methods = await prisma.paymentMethod.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true, name: true, accountInfo: true, instructions: true, active: true, sortOrder: true },
    });
  } catch {
    dbReady = false;
  }

  return (
    <>
      <div className="admin-welcome">
        <div>
          <div className="section-kicker"><span /> COBROS</div>
          <h1>Métodos de pago</h1>
          <p>Configura las opciones de pago que verán los clientes en el chat automático de cada pedido.</p>
        </div>
      </div>
      {!dbReady && <div className="admin-warning" role="status">No se pudo leer PostgreSQL. Revisa DATABASE_URL y aplica las migraciones de Prisma.</div>}
      <AdminPaymentMethods initial={methods} />
    </>
  );
}
