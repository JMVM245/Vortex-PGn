import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { products as catalogProducts, type Product as CatalogProduct } from "@/lib/products";
import { generateProductKey, normalizeProductKey } from "@/lib/keys";
import {
  formatUsd,
  type ChatMessageView,
  type ChatSender,
  type ChatState,
  type DeliveredKeyStatus,
  type DeliveredKeyView,
  type OrderStatusValue,
  type PaymentMethodView,
} from "@/lib/order-constants";
import type { Locale } from "@/lib/i18n/config";
import { translate } from "@/lib/i18n/dictionaries";

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

function categorySlug(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "general";
}

export function findCatalogProduct(slug: string) {
  return catalogProducts.find((product) => product.slug === slug);
}

export async function syncCatalogProduct(product: CatalogProduct) {
  const existing = await prisma.product.findUnique({ where: { slug: product.slug }, select: { id: true } });
  if (existing) return existing;
  const slug = categorySlug(product.category);
  const category = await prisma.category.upsert({
    where: { slug },
    update: {},
    create: { name: product.category, slug },
    select: { id: true },
  });
  try {
    return await prisma.product.upsert({
      where: { slug: product.slug },
      update: {},
      create: {
        slug: product.slug,
        name: product.name,
        summary: product.description.slice(0, 300),
        description: `${product.description} Compatible con ${product.framework}.`,
        priceUsdCents: Math.round(product.price * 100),
        imageUrl: product.image,
        framework: product.framework,
        version: "1.0.0",
        status: "PUBLISHED",
        featured: Boolean(product.label),
        categoryId: category.id,
      },
      select: { id: true },
    });
  } catch {
    const again = await prisma.product.findUnique({ where: { slug: product.slug }, select: { id: true } });
    if (again) return again;
    throw new Error("PRODUCT_SYNC_FAILED");
  }
}

export async function syncAllCatalogProducts() {
  for (const product of catalogProducts) await syncCatalogProduct(product);
  return catalogProducts.length;
}

export async function getActivePaymentMethods(): Promise<PaymentMethodView[]> {
  return prisma.paymentMethod.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true, name: true, accountInfo: true, instructions: true },
  });
}

type OrderChatRecord = {
  status: string;
  paymentMethodId: string | null;
  messages: {
    id: string;
    sender: string;
    body: string;
    attachmentKey: string | null;
    attachmentName: string | null;
    attachmentMime: string | null;
    createdAt: Date;
  }[];
  keys: {
    id: string;
    code: string;
    status: string;
    claimedAt: Date | null;
    product: { name: string; slug: string };
  }[];
};

function toMessageView(message: OrderChatRecord["messages"][number]): ChatMessageView {
  return {
    id: message.id,
    sender: message.sender as ChatSender,
    body: message.body,
    attachment: message.attachmentKey
      ? {
          url: `/api/attachments/${message.id}`,
          name: message.attachmentName ?? "Archivo",
          mime: message.attachmentMime ?? "application/octet-stream",
          isImage: Boolean(message.attachmentMime?.startsWith("image/")),
        }
      : null,
    createdAt: message.createdAt.toISOString(),
  };
}

function toKeyView(key: OrderChatRecord["keys"][number]): DeliveredKeyView {
  return {
    id: key.id,
    code: key.code,
    productName: key.product.name,
    productSlug: key.product.slug,
    status: key.status as DeliveredKeyStatus,
    claimedAt: key.claimedAt?.toISOString() ?? null,
  };
}

export function buildChatState(order: OrderChatRecord, methods: PaymentMethodView[]): ChatState {
  return {
    status: order.status as OrderStatusValue,
    paymentMethodId: order.paymentMethodId,
    messages: order.messages.map(toMessageView),
    keys: order.keys.map(toKeyView),
    methods,
  };
}

const chatSelect = {
  status: true,
  paymentMethodId: true,
  messages: { orderBy: { createdAt: "asc" } },
  keys: {
    where: { status: { in: ["ASSIGNED", "CLAIMED", "REVOKED"] } },
    include: { product: { select: { name: true, slug: true } } },
    orderBy: { createdAt: "asc" },
  },
} satisfies Prisma.OrderSelect;

export async function getCustomerChatState(orderId: string, userId: string) {
  const order = await prisma.order.findFirst({ where: { id: orderId, userId }, select: chatSelect });
  if (!order) return null;
  return buildChatState(order, await getActivePaymentMethods());
}

export async function getAdminChatState(orderId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, select: chatSelect });
  if (!order) return null;
  return buildChatState(order, await getActivePaymentMethods());
}

export async function createOrderForUser(userId: string, product: CatalogProduct) {
  const productRecord = await syncCatalogProduct(product);
  return prisma.$transaction(async (tx) => {
    const existing = await tx.order.findFirst({
      where: {
        userId,
        status: { in: ["PENDING", "PAYMENT_REVIEW"] },
        items: { some: { productId: productRecord.id } },
      },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });
    if (existing) return { ok: true as const, orderId: existing.id, reused: true };

    const [methods, customer] = await Promise.all([
      tx.paymentMethod.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { name: true } }),
      tx.user.findUnique({ where: { id: userId }, select: { name: true } }),
    ]);
    const price = Math.round(product.price * 100);
    const greeting = `¡Hola, ${customer?.name ?? "gracias por tu compra"}! Abrimos este chat por tu pedido de ${product.name}. Total a pagar: ${formatUsd(price)}.`;
    const optionsMessage = methods.length
      ? `Métodos de pago disponibles: ${methods.map((method) => method.name).join(", ")}. Elige uno en el panel de pago para ver los datos de la cuenta.`
      : "Aún no hay métodos de pago activos. Un administrador los configurará en breve; puedes escribir por este chat mientras tanto.";

    const order = await tx.order.create({
      data: {
        userId,
        status: "PENDING",
        currency: "USD",
        subtotal: price,
        tax: 0,
        total: price,
        items: {
          create: { productId: productRecord.id, unitPrice: price, quantity: 1, productName: product.name },
        },
        messages: {
          create: [
            { sender: "SYSTEM", body: greeting },
            { sender: "SYSTEM", body: optionsMessage },
          ],
        },
      },
      select: { id: true },
    });
    return { ok: true as const, orderId: order.id, reused: false };
  });
}

export async function selectPaymentMethod(orderId: string, userId: string, methodId: string, locale: Locale = "es"): Promise<ActionResult> {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({ where: { id: orderId, userId }, select: { status: true, paymentMethodId: true } });
    if (!order) return { ok: false, error: translate(locale, "api.orderNotFound") };
    if (order.status !== "PENDING" && order.status !== "PAYMENT_REVIEW") {
      return { ok: false, error: translate(locale, "api.orderLocked") };
    }
    const method = await tx.paymentMethod.findFirst({ where: { id: methodId, active: true } });
    if (!method) return { ok: false, error: translate(locale, "api.methodUnavailable") };
    if (order.paymentMethodId === method.id) return { ok: true as const };
    await tx.order.update({ where: { id: orderId }, data: { paymentMethodId: method.id } });
    await tx.orderMessage.create({
      data: {
        orderId,
        sender: "SYSTEM",
        body: `Método de pago seleccionado: ${method.name}.\n\n${method.accountInfo}${method.instructions ? `\n\n${method.instructions}` : ""}\n\nCuando completes el pago, envía tu comprobante por este chat.`,
      },
    });
    return { ok: true as const };
  });
}

export async function confirmOrderPayment(orderId: string): Promise<ActionResult<{ keys: { code: string; productName: string }[] }>> {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: {
        items: { include: { product: { select: { id: true, name: true } } } },
        keys: true,
      },
    });
    if (!order) return { ok: false, error: "No encontramos este pedido." };
    if (order.status === "PAID") return { ok: false, error: "Este pedido ya fue confirmado." };
    if (order.status !== "PENDING" && order.status !== "PAYMENT_REVIEW") {
      return { ok: false, error: "Este pedido está cerrado y no se puede confirmar." };
    }

    const now = new Date();
    const delivered: { code: string; productName: string }[] = [];
    for (const item of order.items) {
      const existingKey = order.keys.find((key) => key.orderItemId === item.id && key.status !== "REVOKED");
      if (existingKey) {
        delivered.push({ code: existingKey.code, productName: item.productName });
        continue;
      }
      let assigned = await tx.productKey.findFirst({
        where: { productId: item.productId, status: "AVAILABLE", orderId: null },
        orderBy: { createdAt: "asc" },
      });
      if (assigned) {
        assigned = await tx.productKey.update({
          where: { id: assigned.id },
          data: { status: "ASSIGNED", orderId, orderItemId: item.id, assignedAt: now, deliveredAt: now },
        });
      } else {
        assigned = await createUniqueKey(tx, {
          productId: item.productId,
          orderId,
          orderItemId: item.id,
          status: "ASSIGNED",
          assignedAt: now,
          deliveredAt: now,
        });
      }
      delivered.push({ code: assigned.code, productName: item.productName });
    }

    await tx.order.update({ where: { id: orderId }, data: { status: "PAID", confirmedAt: now } });
    await tx.orderMessage.create({
      data: {
        orderId,
        sender: "SYSTEM",
        body: `Pago confirmado. ¡Gracias por tu compra!\n\n${delivered
          .map((key) => `${key.productName}: ${key.code}`)
          .join("\n")}\n\nCopia tu key y reclámala en «Mis productos» para activar tu recurso en la biblioteca.`,
      },
    });
    await tx.notification.create({
      data: {
        userId: order.userId,
        kind: "ORDER_PAID",
        title: "Pago confirmado y key entregada",
        body: "Tu pedido fue confirmado. Reclama tu producto en Mis productos con la key entregada en el chat.",
      },
    });
    return { ok: true as const, keys: delivered };
  });
}

async function createUniqueKey(
  tx: Prisma.TransactionClient,
  data: {
    productId: string;
    orderId?: string;
    orderItemId?: string;
    status: "AVAILABLE" | "ASSIGNED";
    assignedAt?: Date;
    deliveredAt?: Date;
  },
) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = generateProductKey();
    const exists = await tx.productKey.findUnique({ where: { code }, select: { id: true } });
    if (exists) continue;
    return tx.productKey.create({ data: { code, ...data } });
  }
  throw new Error("KEY_GENERATION_FAILED");
}

export async function rejectOrderProof(orderId: string, note?: string): Promise<ActionResult> {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, select: { status: true } });
    if (!order) return { ok: false, error: "No encontramos este pedido." };
    if (order.status !== "PENDING" && order.status !== "PAYMENT_REVIEW") {
      return { ok: false, error: "Este pedido no tiene un comprobante pendiente por revisar." };
    }
    await tx.order.update({ where: { id: orderId }, data: { status: "PENDING" } });
    await tx.orderMessage.create({
      data: {
        orderId,
        sender: "SYSTEM",
        body: `El comprobante de pago fue rechazado.${note ? ` Motivo: ${note}` : ""}\n\nRevisa los datos de pago y envía un nuevo comprobante por este chat.`,
      },
    });
    return { ok: true as const };
  });
}

export async function cancelOrderByAdmin(orderId: string): Promise<ActionResult> {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, select: { status: true } });
    if (!order) return { ok: false, error: "No encontramos este pedido." };
    if (order.status !== "PENDING" && order.status !== "PAYMENT_REVIEW") {
      return { ok: false, error: "Solo se pueden cancelar pedidos pendientes o en revisión." };
    }
    await tx.order.update({ where: { id: orderId }, data: { status: "CANCELLED", cancelledAt: new Date() } });
    await tx.orderMessage.create({
      data: {
        orderId,
        sender: "SYSTEM",
        body: "Este pedido fue cancelado por el equipo de Vortex. Si tienes dudas, escríbenos por este chat.",
      },
    });
    return { ok: true as const };
  });
}

export async function claimProductKey(userId: string, rawCode: string, locale: Locale = "es"): Promise<ActionResult<{ alreadyClaimed: boolean; productName: string; orderId: string }>> {
  const code = normalizeProductKey(rawCode);
  if (!code) return { ok: false, error: translate(locale, "api.claimInvalid") };
  return prisma.$transaction(async (tx) => {
    const key = await tx.productKey.findUnique({
      where: { code },
      include: {
        product: { select: { name: true } },
        order: { select: { id: true, userId: true, status: true } },
      },
    });
    if (!key) return { ok: false, error: translate(locale, "api.claimKeyNotFound") };
    if (key.status === "REVOKED") return { ok: false, error: translate(locale, "api.claimKeyRevoked") };
    if (!key.order) return { ok: false, error: translate(locale, "api.claimKeyUndelivered") };
    if (key.order.userId !== userId) return { ok: false, error: translate(locale, "api.claimKeyNotYours") };
    if (key.order.status !== "PAID") return { ok: false, error: translate(locale, "api.claimKeyUnpaid") };
    if (key.status === "CLAIMED") {
      return { ok: true as const, alreadyClaimed: true, productName: key.product.name, orderId: key.order.id };
    }
    await tx.productKey.update({ where: { id: key.id }, data: { status: "CLAIMED", claimedAt: new Date() } });
    await tx.orderMessage.create({
      data: {
        orderId: key.order.id,
        sender: "SYSTEM",
        body: `Key reclamada: ${key.product.name} ya está disponible en tu biblioteca de «Mis productos».`,
      },
    });
    return { ok: true as const, alreadyClaimed: false, productName: key.product.name, orderId: key.order.id };
  });
}
