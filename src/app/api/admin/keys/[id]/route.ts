import { NextResponse } from "next/server";
import { hasAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await hasAdminSession())) return NextResponse.json({ error: "Inicia sesión como administrador." }, { status: 401 });
  const { id } = await params;
  try {
    const key = await prisma.productKey.findUnique({ where: { id }, select: { id: true, status: true, orderId: true, product: { select: { name: true } } } });
    if (!key) return NextResponse.json({ error: "Key no encontrada." }, { status: 404 });
    if (key.status === "REVOKED") return NextResponse.json({ ok: true });
    await prisma.$transaction(async (tx) => {
      await tx.productKey.update({ where: { id: key.id }, data: { status: "REVOKED", revokedAt: new Date() } });
      if (key.orderId) {
        await tx.orderMessage.create({
          data: {
            orderId: key.orderId,
            sender: "SYSTEM",
            body: `La key de ${key.product.name} fue revocada por el equipo de Vortex. Escríbenos por este chat si tienes dudas.`,
          },
        });
      }
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No se pudo revocar la key." }, { status: 503 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await hasAdminSession())) return NextResponse.json({ error: "Inicia sesión como administrador." }, { status: 401 });
  const { id } = await params;
  try {
    const key = await prisma.productKey.findUnique({ where: { id }, select: { status: true } });
    if (!key) return NextResponse.json({ error: "Key no encontrada." }, { status: 404 });
    if (key.status !== "AVAILABLE") {
      return NextResponse.json({ error: "Solo se pueden eliminar keys disponibles. Usa «Revocar» para las entregadas." }, { status: 409 });
    }
    await prisma.productKey.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No se pudo eliminar la key." }, { status: 503 });
  }
}
