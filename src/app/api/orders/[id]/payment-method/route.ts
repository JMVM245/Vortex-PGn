import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { selectPaymentMethod } from "@/lib/orders";
import { translator } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

const schema = z.object({ methodId: z.string().min(8).max(191) }).strict();

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const [user, locale] = await Promise.all([getCurrentUser(), getLocale()]);
  const t = translator(locale);
  if (!user) return NextResponse.json({ error: t("api.unauth") }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: t("api.methodInvalid") }, { status: 400 });
  const { id } = await params;
  try {
    const result = await selectPaymentMethod(id, user.id, parsed.data.methodId, locale);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 409 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: t("api.methodFail") }, { status: 503 });
  }
}
