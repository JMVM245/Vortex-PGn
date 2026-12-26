import { NextResponse } from "next/server";
import { z } from "zod";
import { hasAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({ body: z.string().trim().min(1).max(2000) }).strict();

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await hasAdminSession())) return NextResponse.json({ error: "Inicia sesión como administrador." }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Escribe un mensaje válido." }, { status: 400 });
  const { id } = await params;
  try {
    const order = await prisma.order.findUnique({ where: { id }, select: { id: true } });
    if (!order) return NextResponse.json({ error: "Pedido no encontrado." }, { status: 404 });
    await prisma.orderMessage.create({
      data: { orderId: order.id, sender: "ADMIN", authorId: "admin", body: parsed.data.body.replace(/\r\n/g, "\n") },
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "No se pudo enviar el mensaje." }, { status: 503 });
  }
}
