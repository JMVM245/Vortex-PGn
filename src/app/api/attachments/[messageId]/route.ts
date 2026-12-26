import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { hasAdminSession } from "@/lib/admin-auth";
import { readPrivateFile } from "@/lib/storage";
import { translator } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ messageId: string }> }) {
  const { messageId } = await params;
  const t = translator(await getLocale());
  try {
    const message = await prisma.orderMessage.findUnique({
      where: { id: messageId },
      select: {
        attachmentKey: true,
        attachmentName: true,
        attachmentMime: true,
        attachmentSize: true,
        order: { select: { userId: true } },
      },
    });
    if (!message?.attachmentKey) return NextResponse.json({ error: t("attachment.notFound") }, { status: 404 });

    const admin = await hasAdminSession();
    if (!admin) {
      const user = await getCurrentUser();
      if (!user || user.id !== message.order.userId) return NextResponse.json({ error: t("attachment.unauthorized") }, { status: 401 });
    }

    const content = await readPrivateFile(message.attachmentKey);
    if (!content) return NextResponse.json({ error: t("attachment.unavailable") }, { status: 404 });

    const name = (message.attachmentName ?? "archivo").replace(/[^\w.\- ]/g, "_");
    const headers = new Headers({
      "Content-Type": message.attachmentMime ?? content.contentType ?? "application/octet-stream",
      "Content-Disposition": `inline; filename="${name}"; filename*=UTF-8''${encodeURIComponent(message.attachmentName ?? "archivo")}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    });
    if (message.attachmentSize) headers.set("Content-Length", String(message.attachmentSize));
    return new Response(content.body as BodyInit, { status: 200, headers });
  } catch {
    return NextResponse.json({ error: t("attachment.openFail") }, { status: 503 });
  }
}
