import { NextResponse } from "next/server";
import { z } from "zod";
import { hasAdminSession } from "@/lib/admin-auth";
import { rejectOrderProof } from "@/lib/orders";

const schema = z.object({ note: z.string().trim().max(500).optional() }).strict();

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await hasAdminSession())) return NextResponse.json({ error: "Inicia sesión como administrador." }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Revisa la nota de rechazo." }, { status: 400 });
  const { id } = await params;
  try {
    const result = await rejectOrderProof(id, parsed.data.note || undefined);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 409 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No se pudo rechazar el comprobante." }, { status: 503 });
  }
}
