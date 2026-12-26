import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { hasAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

const payloadSchema = z.object({ productId: z.string().min(8).max(191) }).strict();

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as HandleUploadBody | null;
  if (!body) return NextResponse.json({ error: "Solicitud de archivo inválida." }, { status: 400 });

  try {
    const response = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        if (!await hasAdminSession()) throw new Error("Admin authentication required.");
        const payload = payloadSchema.parse(JSON.parse(clientPayload ?? "{}"));
        const product = await prisma.product.findUnique({ where: { id: payload.productId }, select: { id: true, status: true } });
        if (!product || product.status !== "DRAFT" || !pathname.startsWith(`products/${product.id}/`) || !/^[\w/-]+\.zip$/i.test(pathname)) {
          throw new Error("This upload is not authorized.");
        }
        return {
          allowedContentTypes: ["application/zip", "application/x-zip-compressed", "application/octet-stream"],
          maximumSizeInBytes: 200 * 1024 * 1024,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ productId: product.id }),
        };
      },
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        const payload = payloadSchema.parse(JSON.parse(tokenPayload ?? "{}"));
        const product = await prisma.product.findUnique({ where: { id: payload.productId }, select: { id: true, version: true, status: true } });
        if (!product || product.status !== "DRAFT" || !blob.pathname.startsWith(`products/${product.id}/`)) throw new Error("Upload record does not match the product.");
        await prisma.productVersion.upsert({ where: { productId_version: { productId: product.id, version: product.version } }, update: { storageKey: blob.pathname }, create: { productId: product.id, version: product.version, storageKey: blob.pathname, releaseNotes: "Versión inicial" } });
        await prisma.product.update({ where: { id: product.id }, data: { status: "PENDING_REVIEW" } });
      },
    });
    return NextResponse.json(response);
  } catch {
    return NextResponse.json({ error: "No se pudo autorizar o registrar el ZIP. Comprueba la sesión, Vercel Blob y la base de datos PostgreSQL." }, { status: 400 });
  }
}
