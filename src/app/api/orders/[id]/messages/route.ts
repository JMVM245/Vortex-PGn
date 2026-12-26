import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { savePrivateFile } from "@/lib/storage";
import { translator } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

const maxFileBytes = 8 * 1024 * 1024;
const allowedTypes: Record<string, { mime: string; extension: string }> = {
  png: { mime: "image/png", extension: "png" },
  jpg: { mime: "image/jpeg", extension: "jpg" },
  jpeg: { mime: "image/jpeg", extension: "jpg" },
  webp: { mime: "image/webp", extension: "webp" },
  gif: { mime: "image/gif", extension: "gif" },
  pdf: { mime: "application/pdf", extension: "pdf" },
};

function resolveUpload(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const type = (file.type || allowedTypes[extension]?.mime || "").toLowerCase();
  const byMime = Object.values(allowedTypes).find((item) => item.mime === type);
  if (byMime) return byMime;
  return allowedTypes[extension] ?? null;
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const [user, locale] = await Promise.all([getCurrentUser(), getLocale()]);
  const t = translator(locale);
  if (!user) return NextResponse.json({ error: t("api.unauth") }, { status: 401 });
  const { id } = await params;
  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: t("api.invalidMessage") }, { status: 400 });

  const rawBody = String(form.get("body") ?? "").replace(/\r\n/g, "\n").trim();
  const rawFile = form.get("file");
  const file = rawFile instanceof File && rawFile.size > 0 ? rawFile : null;

  try {
    const order = await prisma.order.findFirst({ where: { id, userId: user.id }, select: { id: true, status: true } });
    if (!order) return NextResponse.json({ error: t("api.orderNotFound") }, { status: 404 });
    if (order.status === "CANCELLED" || order.status === "REFUNDED" || order.status === "FAILED") {
      return NextResponse.json({ error: t("chat.closed") }, { status: 409 });
    }

    if (file) {
      if (order.status !== "PENDING" && order.status !== "PAYMENT_REVIEW") {
        return NextResponse.json({ error: t("api.proofClosed") }, { status: 409 });
      }
      if (file.size > maxFileBytes) return NextResponse.json({ error: t("chat.errSize") }, { status: 413 });
      const upload = resolveUpload(file);
      if (!upload) return NextResponse.json({ error: t("api.proofFormat") }, { status: 415 });
      if (rawBody.length > 1000) return NextResponse.json({ error: t("api.textTooLong") }, { status: 400 });

      const bytes = new Uint8Array(await file.arrayBuffer());
      const storageKey = await savePrivateFile(`order-proofs/${order.id}`, bytes, upload.mime, upload.extension);
      const fileName = (file.name || `comprobante.${upload.extension}`).replace(/[\\/\r\n"]/g, "_").slice(0, 120);

      await prisma.$transaction(async (tx) => {
        await tx.orderMessage.create({
          data: {
            orderId: order.id,
            sender: "CUSTOMER",
            authorId: user.id,
            body: rawBody || "Comprobante de pago",
            attachmentKey: storageKey,
            attachmentName: fileName,
            attachmentMime: upload.mime,
            attachmentSize: file.size,
          },
        });
        if (order.status === "PENDING") {
          await tx.order.update({ where: { id: order.id }, data: { status: "PAYMENT_REVIEW" } });
        }
        await tx.orderMessage.create({
          data: {
            orderId: order.id,
            sender: "SYSTEM",
            body: order.status === "PENDING"
              ? "Comprobante recibido. Un administrador verificará tu pago y te avisará por este chat."
              : "Nuevo comprobante recibido. Un administrador lo revisará y te avisará por este chat.",
          },
        });
      });
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    if (!rawBody) return NextResponse.json({ error: t("chat.errEmpty") }, { status: 400 });
    if (rawBody.length > 2000) return NextResponse.json({ error: t("api.messageTooLong") }, { status: 400 });
    await prisma.orderMessage.create({
      data: { orderId: order.id, sender: "CUSTOMER", authorId: user.id, body: rawBody },
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (cause) {
    console.error("No se pudo enviar el mensaje:", cause instanceof Error ? cause.message : cause);
    return NextResponse.json({ error: t("api.sendFail") }, { status: 503 });
  }
}
