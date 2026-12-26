import { del } from "@vercel/blob";
import { NextResponse } from "next/server";
import { z } from "zod";
import { hasAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().trim().min(3).max(180),
  summary: z.string().trim().min(10).max(300),
  description: z.string().trim().min(20).max(10000),
  framework: z.string().trim().min(2).max(80),
  priceUsd: z.number().finite().min(0.5).max(10000),
}).strict();

type Context = { params: Promise<{ id: string }> };
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function PATCH(request: Request, { params }: Context) {
  if (!await hasAdminSession()) return fail("Inicia sesión como administrador.", 401);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Revisa los campos del producto.", 400);
  const { id } = await params;
  const { priceUsd, ...data } = parsed.data;
  try {
    await prisma.product.update({ where: { id }, data: { ...data, priceUsdCents: Math.round(priceUsd * 100) } });
    return NextResponse.json({ ok: true });
  } catch {
    return fail("No se pudo guardar el producto.", 503);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  if (!await hasAdminSession()) return fail("Inicia sesión como administrador.", 401);
  const { id } = await params;
  try {
    const product = await prisma.product.findUnique({
      where: { id },
      select: { versions: { select: { storageKey: true } }, _count: { select: { orderItems: true } } },
    });
    if (!product) return fail("El producto ya no existe.", 404);
    if (product._count.orderItems > 0) return fail("Este producto tiene pedidos y no se puede eliminar.", 409);
    await prisma.product.delete({ where: { id } });
    const files = product.versions.map((version) => version.storageKey).filter((key) => !key.startsWith("local:"));
    if (files.length) await del(files).catch(() => console.error("No se pudo borrar el ZIP del producto", id));
    return NextResponse.json({ ok: true });
  } catch {
    return fail("No se pudo eliminar el producto.", 503);
  }
}
