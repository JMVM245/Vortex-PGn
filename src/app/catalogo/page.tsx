import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { Catalog } from "@/components/catalog";
import { products } from "@/lib/products";
import { translator } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = translator(await getLocale());
  return { title: t("catalog.metaTitle"), description: t("catalog.metaDescription") };
}

export default async function CatalogPage({ searchParams }: { searchParams: Promise<{ categoria?: string }> }) {
  const { categoria } = await searchParams;
  const locale = await getLocale();
  const t = translator(locale);
  return <main><SiteHeader /><section className="catalog-hero"><div className="section-kicker"><span /> {t("catalog.kicker")}</div><h1>{t("catalog.title1")}<br /><span>{t("catalog.title2")}</span></h1><p>{t("catalog.p")}</p><div className="catalog-count"><span>{String(products.length).padStart(2, "0")}</span> {t("catalog.selected")} <i /> {t("catalog.newMonth")}</div></section><Catalog products={products} initialCategory={categoria} locale={locale} /></main>;
}
