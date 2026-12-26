import { NextResponse } from "next/server";
import { hasAdminSession } from "@/lib/admin-auth";
import { confirmOrderPayment } from "@/lib/orders";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await hasAdminSession())) return NextResponse.json({ error: "Inicia sesión como administrador." }, { status: 401 });
  const { id } = await params;
  try {
    const result = await confirmOrderPayment(id);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 409 });
    return NextResponse.json({ ok: true, keys: result.keys });
  } catch (cause) {
    console.error("No se pudo confirmar el pago:", cause instanceof Error ? cause.message : cause);
    return NextResponse.json({ error: "No se pudo confirmar el pago ni generar la key." }, { status: 503 });
  }
}
