import { NextResponse } from "next/server";
import { hasAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { paymentMethodPatchSchema as patchSchema } from "@/lib/payment-method-schema";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await hasAdminSession())) return NextResponse.json({ error: "Inicia sesión como administrador." }, { status: 401 });
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Revisa los campos del método de pago." }, { status: 400 });
  const { id } = await params;
  try {
    const data = parsed.data;
    const method = await prisma.paymentMethod.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.accountInfo !== undefined ? { accountInfo: data.accountInfo } : {}),
        ...(data.instructions !== undefined ? { instructions: data.instructions ? data.instructions : null } : {}),
        ...(data.active !== undefined ? { active: data.active } : {}),
        ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
      },
    });
    return NextResponse.json({ method });
  } catch {
    return NextResponse.json({ error: "No se pudo actualizar el método de pago." }, { status: 503 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await hasAdminSession())) return NextResponse.json({ error: "Inicia sesión como administrador." }, { status: 401 });
  const { id } = await params;
  try {
    await prisma.paymentMethod.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No se pudo eliminar el método de pago." }, { status: 503 });
  }
}
