import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Star } from "lucide-react";
import type { CSSProperties } from "react";
import type { Product } from "@/lib/products";
import type { Locale } from "@/lib/i18n/config";
import { categoryLabel, productLabel, translator } from "@/lib/i18n/dictionaries";

export function ProductCard({ product, locale }: { product: Product; locale: Locale }) {
  const t = translator(locale);
  return (
    <article className="product-card">
      <Link href={`/catalogo/${product.slug}`} className="product-art" style={{ "--art-a": product.colors[0], "--art-b": product.colors[1] } as CSSProperties} aria-label={t("common.viewProduct", { name: product.name })}>
        <Image src={product.image} alt={t("common.illustration", { name: product.name })} fill sizes="(max-width: 760px) 100vw, 33vw" className="product-image" />
        <span className="art-word">{product.name}</span>
        {product.label && <span className="product-label">{productLabel(locale, product.label)}</span>}
        <span className="art-open"><ArrowUpRight size={16} /></span>
      </Link>
      <div className="product-info">
        <div className="product-meta"><span>{categoryLabel(locale, product.category)}</span><span className="rating"><Star size={12} fill="currentColor" /> {product.rating} <i>·</i> {t("common.sales", { count: product.sales })}</span></div>
        <Link href={`/catalogo/${product.slug}`} className="product-title">{product.name}</Link>
        <p>{product.framework}</p>
        <div className="product-bottom"><strong>${product.price.toFixed(2)} <small>USD</small></strong><Link href={`/catalogo/${product.slug}`} aria-label={t("common.productDetails", { name: product.name })} className="buy-link">{t("common.viewDetails")} <ArrowUpRight size={14} /></Link></div>
      </div>
    </article>
  );
}
