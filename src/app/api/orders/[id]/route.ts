import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getCustomerChatState } from "@/lib/orders";
import { translator } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const [user, locale] = await Promise.all([getCurrentUser(), getLocale()]);
  const t = translator(locale);
  if (!user) return NextResponse.json({ error: t("api.unauth") }, { status: 401 });
  const { id } = await params;
  try {
    const state = await getCustomerChatState(id, user.id);
    if (!state) return NextResponse.json({ error: t("api.orderNotFound") }, { status: 404 });
    return NextResponse.json(state, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: t("api.orderLoadFail") }, { status: 503 });
  }
}
