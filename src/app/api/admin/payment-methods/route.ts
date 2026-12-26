import { NextResponse } from "next/server";
import { hasAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { paymentMethodSchema } from "@/lib/payment-method-schema";

export async function GET() {
  if (!(await hasAdminSession())) return NextResponse.json({ error: "Inicia sesión como administrador." }, { status: 401 });
  try {
    const methods = await prisma.paymentMethod.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
    return NextResponse.json({ methods });
  } catch {
    return NextResponse.json({ error: "No se pudieron cargar los métodos de pago." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!(await hasAdminSession())) return NextResponse.json({ error: "Inicia sesión como administrador." }, { status: 401 });
  const parsed = paymentMethodSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Revisa los campos del método de pago." }, { status: 400 });
  try {
    const data = parsed.data;
    const method = await prisma.paymentMethod.create({
      data: {
        name: data.name,
        accountInfo: data.accountInfo,
        instructions: data.instructions ? data.instructions : null,
        active: data.active ?? true,
        sortOrder: data.sortOrder ?? 0,
      },
    });
    return NextResponse.json({ method }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "No se pudo guardar el método de pago." }, { status: 503 });
  }
}
