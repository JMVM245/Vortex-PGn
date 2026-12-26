import { NextResponse } from "next/server";
import { z } from "zod";
import { hasAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().trim().min(3).max(180),
  slug: z.string().trim().min(3).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  category: z.string().trim().min(2).max(100),
  summary: z.string().trim().min(10).max(300),
  description: z.string().trim().min(20).max(10000),
  framework: z.string().trim().min(2).max(80),
  priceUsd: z.number().finite().min(0.5).max(10000),
  imageUrl: z.string().regex(/^\/images\/[a-zA-Z0-9._-]+\.svg$/),
}).strict();

function toCategorySlug(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function POST(request: Request) {
  if (!await hasAdminSession()) return NextResponse.json({ error: "Inicia sesión como administrador." }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Revisa los campos del producto." }, { status: 400 });

  try {
    const data = parsed.data;
    const category = await prisma.category.upsert({ where: { slug: toCategorySlug(data.category) }, update: { name: data.category }, create: { name: data.category, slug: toCategorySlug(data.category) } });
    const dataToSave = {
      slug: data.slug,
      name: data.name,
      summary: data.summary,
      description: data.description,
      priceUsdCents: Math.round(data.priceUsd * 100),
      imageUrl: data.imageUrl,
      framework: data.framework,
      version: "1.0.0",
      categoryId: category.id,
    };
    const existing = await prisma.product.findUnique({ where: { slug: data.slug }, include: { versions: { select: { id: true }, take: 1 } } });
    if (existing && (existing.status !== "DRAFT" || existing.versions.length > 0)) {
      return NextResponse.json({ error: "Ese slug ya está ocupado por un recurso existente." }, { status: 409 });
    }
    const product = existing
      ? await prisma.product.update({ where: { id: existing.id }, data: dataToSave, select: { id: true, name: true, slug: true, status: true } })
      : await prisma.product.create({ data: { ...dataToSave, status: "DRAFT" }, select: { id: true, name: true, slug: true, status: true } });
    return NextResponse.json({ product }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "No se pudo guardar. Comprueba la conexión con PostgreSQL y que el slug no esté repetido." }, { status: 503 });
  }
}
