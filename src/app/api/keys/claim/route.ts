import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { claimProductKey } from "@/lib/orders";
import { translator } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

const schema = z.object({ key: z.string().trim().min(4).max(120) }).strict();

export async function POST(request: Request) {
  const [user, locale] = await Promise.all([getCurrentUser(), getLocale()]);
  const t = translator(locale);
  if (!user) return NextResponse.json({ error: t("api.claimLogin") }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: t("api.claimInvalid") }, { status: 400 });
  try {
    const result = await claimProductKey(user.id, parsed.data.key, locale);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
    return NextResponse.json({ ok: true, alreadyClaimed: result.alreadyClaimed, productName: result.productName, orderId: result.orderId });
  } catch (cause) {
    console.error("No se pudo reclamar la key:", cause instanceof Error ? cause.message : cause);
    return NextResponse.json({ error: t("api.claimFail") }, { status: 503 });
  }
}
