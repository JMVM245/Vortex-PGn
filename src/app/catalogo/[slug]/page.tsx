import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Check, Code2, Download, KeyRound, MessageSquareText, ShieldCheck, Star } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { BuyButton } from "@/components/buy-button";
import { getCurrentUser } from "@/lib/auth";
import { products } from "@/lib/products";
import type { Locale } from "@/lib/i18n/config";
import { categoryLabel, translateOr, translator } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

function productDescription(locale: Locale, slug: string, fallback: string) {
  return translateOr(locale, `product.${slug}.description`, fallback);
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getLocale();
  const t = translator(locale);
  const product = products.find((item) => item.slug === slug);
  return product
    ? { title: product.name, description: productDescription(locale, product.slug, product.description) }
    : { title: t("detail.metaNotFound") };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const locale = await getLocale();
  const t = translator(locale);
  const product = products.find((item) => item.slug === slug);
  if (!product) notFound();
  const user = await getCurrentUser();

  return (
    <main>
      <SiteHeader />
      <div className="detail-wrap">
        <Link href="/catalogo" className="back-link"><ArrowLeft size={14} /> {t("detail.back")}</Link>
        <div className="detail-layout">
          <section>
            <div className="detail-art" style={{ "--art-a": product.colors[0], "--art-b": product.colors[1] } as CSSProperties}>
              <Image src={product.image} alt={t("common.illustration", { name: product.name })} fill sizes="(max-width: 760px) 100vw, 65vw" priority />
              <span className="detail-word">{product.name}</span>
              <span className="detail-owner">VORTEX SCRIPTS <i /> {t("detail.owner")}</span>
            </div>
            <div className="detail-description">
              <div className="section-kicker"><span /> {t("detail.kicker")}</div>
              <h1>{product.name}</h1>
              <p>{productDescription(locale, product.slug, product.description)} {t("detail.extended")}</p>
              <h2>{t("detail.featuresTitle")}</h2>
              <ul>
                <li><Check size={14} /> {t("detail.feature1")}</li>
                <li><Check size={14} /> {t("detail.feature2", { framework: product.framework })}</li>
                <li><Check size={14} /> {t("detail.feature3")}</li>
                <li><Check size={14} /> {t("detail.feature4")}</li>
              </ul>
              <div className="spec-grid">
                <div><span>{t("detail.specVersion")}</span><b>1.0.0</b></div>
                <div><span>{t("detail.specDeps")}</span><b>{t("detail.specDepsValue")}</b></div>
                <div><span>{t("detail.specUpdated")}</span><b>{t("detail.specUpdatedValue")}</b></div>
              </div>
            </div>
          </section>
          <aside className="purchase-panel">
            <div className="product-meta">
              <span>{categoryLabel(locale, product.category)}</span>
              <span className="rating"><Star size={12} fill="currentColor" /> {product.rating}</span>
            </div>
            <h2>{product.name}</h2>
            <p className="purchase-framework">{t("detail.compatible", { framework: product.framework })}</p>
            <div className="purchase-price">${product.price.toFixed(2)} <small>USD</small></div>
            <BuyButton slug={product.slug} loggedIn={Boolean(user)} locale={locale} />
            <div className="purchase-includes">
              <b>{t("detail.includes")}</b>
              <span><MessageSquareText size={14} /> {t("detail.includes1")}</span>
              <span><KeyRound size={14} /> {t("detail.includes2")}</span>
              <span><Download size={14} /> {t("detail.includes3")}</span>
              <span><Code2 size={14} /> {t("detail.includes4")}</span>
              <span><ShieldCheck size={14} /> {t("detail.includes5")}</span>
            </div>
            <div className="seller-line">
              <span className="seller-avatar">V</span>
              <span>{t("detail.publishedBy")} <b>VORTEX SCRIPTS</b></span>
              <ArrowUpRight size={13} />
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
