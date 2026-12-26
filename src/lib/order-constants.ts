import type { Locale } from "@/lib/i18n/config";
import { translate } from "@/lib/i18n/dictionaries";

export type OrderStatusValue = "PENDING" | "PAYMENT_REVIEW" | "PAID" | "FAILED" | "REFUNDED" | "CANCELLED";
export type ChatSender = "CUSTOMER" | "ADMIN" | "SYSTEM";
export type DeliveredKeyStatus = "AVAILABLE" | "ASSIGNED" | "CLAIMED" | "REVOKED";

export type ChatAttachmentView = {
  url: string;
  name: string;
  mime: string;
  isImage: boolean;
};

export type ChatMessageView = {
  id: string;
  sender: ChatSender;
  body: string;
  attachment: ChatAttachmentView | null;
  createdAt: string;
};

export type PaymentMethodView = {
  id: string;
  name: string;
  accountInfo: string;
  instructions: string | null;
};

export type DeliveredKeyView = {
  id: string;
  code: string;
  productName: string;
  productSlug: string | null;
  status: DeliveredKeyStatus;
  claimedAt: string | null;
};

export type ChatState = {
  status: OrderStatusValue;
  paymentMethodId: string | null;
  messages: ChatMessageView[];
  keys: DeliveredKeyView[];
  methods: PaymentMethodView[];
};

export const ORDER_STATUS_META: Record<OrderStatusValue, { label: string; hint: string; tone: "pending" | "review" | "paid" | "danger" | "muted" }> = {
  PENDING: { label: "Esperando pago", hint: "Elige un método de pago y envía tu comprobante en el chat.", tone: "pending" },
  PAYMENT_REVIEW: { label: "Comprobante en revisión", hint: "Un administrador está verificando tu pago. Te avisaremos por el chat.", tone: "review" },
  PAID: { label: "Pago confirmado", hint: "Tu key fue entregada en el chat. Reclámala en Mis productos.", tone: "paid" },
  FAILED: { label: "Pago fallido", hint: "El pago no se completó. Escríbenos por el chat del pedido.", tone: "danger" },
  REFUNDED: { label: "Reembolsado", hint: "Este pedido fue reembolsado.", tone: "muted" },
  CANCELLED: { label: "Cancelado", hint: "Este pedido fue cancelado.", tone: "danger" },
};

export function getOrderStatusMeta(locale: Locale, status: OrderStatusValue) {
  const base = ORDER_STATUS_META[status] ?? ORDER_STATUS_META.PENDING;
  return {
    label: translate(locale, `status.${status}.label`),
    hint: translate(locale, `status.${status}.hint`),
    tone: base.tone,
  };
}

export function formatUsd(cents: number) {
  return `$${(cents / 100).toFixed(2)} USD`;
}

const dateLocales: Record<Locale, string> = { es: "es-CO", en: "en-US", pt: "pt-BR" };
const dateFormatters = new Map<Locale, Intl.DateTimeFormat>();

function dateFormatterFor(locale: Locale) {
  let formatter = dateFormatters.get(locale);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(dateLocales[locale] ?? dateLocales.es, {
      timeZone: "America/Bogota",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    dateFormatters.set(locale, formatter);
  }
  return formatter;
}

export function formatDateTime(value: string | Date, locale: Locale = "es") {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return dateFormatterFor(locale).format(date).replace(",", " ·");
}
