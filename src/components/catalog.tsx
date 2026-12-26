"use client";

import { useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import type { Product } from "@/lib/products";
import type { Locale } from "@/lib/i18n/config";
import { categoryLabel, translator } from "@/lib/i18n/dictionaries";
import { ProductCard } from "@/components/product-card";

const allFrameworks = ["QBCore", "Qbox", "ESX", "Standalone"] as const;
type SortKey = "featured" | "priceAsc" | "priceDesc" | "rating";

export function Catalog({ products, initialCategory, locale }: { products: Product[]; initialCategory?: string; locale: Locale }) {
  const t = translator(locale);
  const productCategories = useMemo(() => [...new Set(products.map((p) => p.category))], [products]);
  const firstCategory = initialCategory && productCategories.includes(initialCategory) ? initialCategory : "all";
  const [query, setQuery] = useState("");
  const [framework, setFramework] = useState("all");
  const [category, setCategory] = useState(firstCategory);
  const [sort, setSort] = useState<SortKey>("featured");
  const [mobileFilters, setMobileFilters] = useState(false);
  const categories = ["all", ...productCategories];
  const visible = useMemo(() => {
    const search = query.toLowerCase();
    const frameworkQuery = framework === "all" ? "" : framework.toLowerCase();
    const filtered = products.filter((p) => {
      const categoryText = `${p.category} ${categoryLabel(locale, p.category)}`;
      const description = p.slug ? `${p.description} ${t(`product.${p.slug}.description`)}` : p.description;
      const haystack = `${p.name} ${categoryText} ${p.framework} ${p.description} ${description}`.toLowerCase();
      return haystack.includes(search) && (!frameworkQuery || p.framework.toLowerCase().includes(frameworkQuery)) && (category === "all" || p.category === category);
    });
    if (sort === "priceAsc") filtered.sort((a, b) => a.price - b.price);
    if (sort === "priceDesc") filtered.sort((a, b) => b.price - a.price);
    if (sort === "rating") filtered.sort((a, b) => Number(b.rating) - Number(a.rating));
    return filtered;
  }, [category, framework, locale, products, query, sort, t]);
  const categoryText = (value: string) => (value === "all" ? t("category.all") : categoryLabel(locale, value));
  const frameworkText = (value: string) => (value === "all" ? t("category.all") : value);

  return (
    <section className="catalog-wrap">
      <div className="catalog-toolbar">
        <div className="catalog-search">
          <Search size={17} />
          <input aria-label={t("catalog.searchAria")} placeholder={t("catalog.searchPlaceholder")} value={query} onChange={(e) => setQuery(e.target.value)} />
          {query && <button aria-label={t("catalog.clearSearch")} onClick={() => setQuery("")}><X size={15} /></button>}
          <kbd>⌘ K</kbd>
        </div>
        <button className="mobile-filter-button" onClick={() => setMobileFilters(!mobileFilters)}><SlidersHorizontal size={16} /> {t("catalog.filters")}</button>
        <div className="sort-control">
          <span>{t("catalog.sortBy")}</span>
          <select aria-label={t("catalog.sortAria")} value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            <option value="featured">{t("catalog.sort.featured")}</option>
            <option value="priceAsc">{t("catalog.sort.priceAsc")}</option>
            <option value="priceDesc">{t("catalog.sort.priceDesc")}</option>
            <option value="rating">{t("catalog.sort.rating")}</option>
          </select>
        </div>
      </div>
      <div className="catalog-layout">
        <aside className={mobileFilters ? "catalog-sidebar sidebar-open" : "catalog-sidebar"}>
          <div className="filter-title"><b>{t("catalog.category")}</b><span>+</span></div>
          {categories.map((c) => (
            <button className={category === c ? "filter-option active" : "filter-option"} key={c} onClick={() => setCategory(c)}>
              <span className="filter-radio" />{categoryText(c)}
              <small>{c === "all" ? products.length : products.filter((p) => p.category === c).length}</small>
            </button>
          ))}
          <div className="filter-title framework-filter-title"><b>{t("catalog.framework")}</b><span>+</span></div>
          {["all", ...allFrameworks].map((f) => (
            <button className={framework === f ? "filter-option active" : "filter-option"} key={f} onClick={() => setFramework(f)}>
              <span className="filter-radio" />{frameworkText(f)}
              <small>{f === "all" ? products.length : products.filter((p) => p.framework.toLowerCase().includes(f.toLowerCase())).length}</small>
            </button>
          ))}
          <div className="sidebar-note"><span>✳</span><p>{t("catalog.askTitle")}</p><a href="mailto:soporte@vortexscripts.com">{t("catalog.askLink")}</a></div>
        </aside>
        <div className="catalog-results">
          <div className="results-top"><span><b>{visible.length}</b> {t("catalog.found")}</span><span className="results-live"><i /> {t("catalog.available")}</span></div>
          {visible.length ? (
            <div className="product-grid catalog-grid">{visible.map((product) => <ProductCard key={product.slug} product={product} locale={locale} />)}</div>
          ) : (
            <div className="empty-results"><Search size={22} /><h3>{t("catalog.emptyTitle")}</h3><p>{t("catalog.emptyP")}</p><button onClick={() => { setQuery(""); setFramework("all"); setCategory("all"); }}>{t("catalog.clearFilters")}</button></div>
          )}
        </div>
      </div>
    </section>
  );
}
