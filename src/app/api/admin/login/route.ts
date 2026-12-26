import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSession, verifyAdminPassword } from "@/lib/admin-auth";

const schema = z.object({ password: z.string().min(1).max(256) }).strict();

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !verifyAdminPassword(parsed.data?.password ?? "")) {
    return NextResponse.json({ error: "La contraseña no es válida." }, { status: 401 });
  }
  try {
    await createAdminSession();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Configura ADMIN_SESSION_SECRET en el servidor." }, { status: 503 });
  }
}
