import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createOrderForUser, findCatalogProduct } from "@/lib/orders";
import { translator } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

const schema = z.object({ slug: z.string().min(1).max(160) }).strict();

export async function POST(request: Request) {
  const [user, locale] = await Promise.all([getCurrentUser(), getLocale()]);
  const t = translator(locale);
  if (!user) {
    return NextResponse.json({ error: t("api.orderLogin"), loginUrl: "/login" }, { status: 401 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: t("api.invalidRequest") }, { status: 400 });
  const product = findCatalogProduct(parsed.data.slug);
  if (!product) return NextResponse.json({ error: t("api.productNotFound") }, { status: 404 });

  try {
    const result = await createOrderForUser(user.id, product);
    return NextResponse.json({ orderId: result.orderId, reused: result.reused }, { status: result.reused ? 200 : 201 });
  } catch (cause) {
    console.error("No se pudo crear el pedido:", cause instanceof Error ? cause.message : cause);
    return NextResponse.json({ error: t("api.orderCreateFail") }, { status: 503 });
  }
}
