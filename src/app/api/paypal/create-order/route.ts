import { NextResponse } from "next/server";
import { z } from "zod";
import { getPayableProduct, paypalReady, paypalRequest } from "@/lib/paypal";
import { translator } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

const bodySchema = z.object({ slug: z.string().min(1).max(160) }).strict();

export async function POST(request: Request) {
  const t = translator(await getLocale());
  if (!paypalReady()) return NextResponse.json({ error: t("paypal.serverNotConfigured") }, { status: 503 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: t("api.invalidRequest") }, { status: 400 });
  const product = getPayableProduct(parsed.data.slug);
  if (!product) return NextResponse.json({ error: t("api.productNotFound") }, { status: 404 });

  try {
    const appUrl = process.env.APP_URL!;
    const order = await paypalRequest("/v2/checkout/orders", {
      method: "POST",
      headers: { "PayPal-Request-Id": crypto.randomUUID() },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [{
          custom_id: product.slug,
          description: product.name,
          amount: { currency_code: "USD", value: product.price.toFixed(2) },
          items: [{ name: product.name, quantity: "1", unit_amount: { currency_code: "USD", value: product.price.toFixed(2) } }],
        }],
        application_context: {
          brand_name: "VORTEX SCRIPTS",
          user_action: "PAY_NOW",
          return_url: `${appUrl}/checkout/paypal/return`,
          cancel_url: `${appUrl}/checkout/paypal/cancel`,
        },
      }),
    });
    const approve = order.links?.find((link: { rel: string; href: string }) => link.rel === "approve");
    if (!order.id || !approve?.href) return NextResponse.json({ error: t("paypal.badApproval") }, { status: 502 });
    return NextResponse.json({ approvalUrl: approve.href });
  } catch {
    return NextResponse.json({ error: t("paypal.createFail") }, { status: 502 });
  }
}
