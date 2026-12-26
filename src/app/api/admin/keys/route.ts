import { NextResponse } from "next/server";
import { z } from "zod";
import { hasAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { generateProductKey, normalizeProductKey } from "@/lib/keys";

const schema = z
  .object({
    productId: z.string().min(8).max(191),
    keys: z.string().max(30000).optional(),
    count: z.number().int().min(1).max(50).optional(),
  })
  .strict();

export async function POST(request: Request) {
  if (!(await hasAdminSession())) return NextResponse.json({ error: "Inicia sesión como administrador." }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Solicitud de keys no válida." }, { status: 400 });
  const { productId, keys, count } = parsed.data;
  const hasKeys = Boolean(keys?.trim());
  if (hasKeys === Boolean(count)) {
    return NextResponse.json({ error: "Envía una lista de keys o una cantidad a generar, pero no ambas." }, { status: 400 });
  }

  try {
    const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
    if (!product) return NextResponse.json({ error: "Producto no encontrado." }, { status: 404 });

    if (count) {
      const codes = new Set<string>();
      while (codes.size < count) codes.add(generateProductKey());
      const result = await prisma.productKey.createMany({
        data: [...codes].map((code) => ({ code, productId: product.id, status: "AVAILABLE" as const })),
        skipDuplicates: true,
      });
      return NextResponse.json({ ok: true, created: result.count, skipped: count - result.count }, { status: 201 });
    }

    const lines = (keys ?? "")
      .split(/\r?\n/)
      .map((line) => normalizeProductKey(line))
      .filter(Boolean);
    if (!lines.length) return NextResponse.json({ error: "Agrega al menos una key." }, { status: 400 });
    if (lines.length > 200) return NextResponse.json({ error: "Puedes agregar hasta 200 keys por lote." }, { status: 400 });
    const invalid = lines.find((line) => !/^[A-Z0-9][A-Z0-9_-]{5,119}$/.test(line));
    if (invalid) {
      return NextResponse.json({ error: `Key no válida: "${invalid.slice(0, 40)}". Usa entre 6 y 120 caracteres: letras, números, guiones o guiones bajos.` }, { status: 400 });
    }
    const unique = [...new Set(lines)];
    const result = await prisma.productKey.createMany({
      data: unique.map((code) => ({ code, productId: product.id, status: "AVAILABLE" as const })),
      skipDuplicates: true,
    });
    return NextResponse.json({ ok: true, created: result.count, skipped: lines.length - result.count }, { status: 201 });
  } catch (cause) {
    console.error("No se pudieron agregar keys:", cause instanceof Error ? cause.message : cause);
    return NextResponse.json({ error: "No se pudieron guardar las keys." }, { status: 503 });
  }
}
