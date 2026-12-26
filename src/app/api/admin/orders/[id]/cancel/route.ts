import { NextResponse } from "next/server";
import { hasAdminSession } from "@/lib/admin-auth";
import { cancelOrderByAdmin } from "@/lib/orders";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await hasAdminSession())) return NextResponse.json({ error: "Inicia sesión como administrador." }, { status: 401 });
  const { id } = await params;
  try {
    const result = await cancelOrderByAdmin(id);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 409 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No se pudo cancelar el pedido." }, { status: 503 });
  }
}
