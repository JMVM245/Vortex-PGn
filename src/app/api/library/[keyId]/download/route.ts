import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { readPrivateFile } from "@/lib/storage";
import { translator } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ keyId: string }> }) {
  const [user, locale] = await Promise.all([getCurrentUser(), getLocale()]);
  const t = translator(locale);
  if (!user) return NextResponse.json({ error: t("download.login") }, { status: 401 });
  const { keyId } = await params;

  try {
    const key = await prisma.productKey.findUnique({
      where: { id: keyId },
      include: {
        order: { select: { userId: true, status: true } },
        product: {
          select: {
            slug: true,
            name: true,
            versions: { orderBy: { createdAt: "desc" }, take: 1, select: { id: true, version: true, storageKey: true } },
          },
        },
      },
    });
    if (!key || !key.order || key.order.userId !== user.id) {
      return NextResponse.json({ error: t("download.notFound") }, { status: 404 });
    }
    if (key.status !== "CLAIMED") {
      return NextResponse.json({ error: t("download.claimFirst") }, { status: 403 });
    }
    if (key.order.status !== "PAID") {
      return NextResponse.json({ error: t("download.unpaid") }, { status: 403 });
    }
    const version = key.product.versions[0];
    if (!version) {
      return NextResponse.json({ error: t("download.noFile") }, { status: 404 });
    }
    const content = await readPrivateFile(version.storageKey);
    if (!content) {
      return NextResponse.json({ error: t("download.readFail") }, { status: 404 });
    }

    await prisma.downloadEvent.create({
      data: { userId: user.id, versionId: version.id },
    }).catch(() => undefined);
    await prisma.product.update({
      where: { id: key.productId },
      data: { downloadCount: { increment: 1 } },
    }).catch(() => undefined);

    const fileName = `${key.product.slug}-v${version.version}.zip`;
    return new Response(content.body as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (cause) {
    console.error("No se pudo descargar el producto:", cause instanceof Error ? cause.message : cause);
    return NextResponse.json({ error: t("download.prepareFail") }, { status: 503 });
  }
}
