import Link from "next/link";
import Image from "next/image";
import { ArrowDownRight, ArrowRight, ArrowUpRight, ChevronRight, Code2, Download, LockKeyhole, Play } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { ProductCard } from "@/components/product-card";
import { products } from "@/lib/products";
import { categoryLabel, translator } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

const categoryIcons = ["⌘", "◈", "✳", "▤"];
const categoryNames = ["Sistemas", "Policía", "Médico", "Vehículos"];
const featuredSlugs = ["vortex-inventory", "pulse-dispatch", "medic-core"];

export default async function Home() {
  const locale = await getLocale();
  const t = translator(locale);
  const featured = featuredSlugs
    .map((slug) => products.find((product) => product.slug === slug))
    .filter((product): product is (typeof products)[number] => Boolean(product));
  const faqs = [1, 2, 3, 4].map((index) => ({ q: t(`home.faq.q${index}`), a: t(`home.faq.a${index}`) }));
  const updates = [1, 2, 3].map((index) => ({
    date: t(`home.updates.${index}.date`),
    tag: t(`home.updates.${index}.tag`),
    title: t(`home.updates.${index}.title`),
    p: t(`home.updates.${index}.p`),
  }));

  return (
    <main>
      <SiteHeader />
      <section className="hero">
        <div className="hero-glow" />
        <div className="hero-grid" />
        <div className="hero-content">
          <div className="eyebrow"><span className="live-dot" /> {t("home.eyebrow")} <span className="eyebrow-line" /></div>
          <h1>{t("home.title1")}<br /><span>{t("home.title2")}</span></h1>
          <p className="hero-description">{t("home.description")}</p>
          <div className="hero-buttons"><Link href="/catalogo" className="button-primary">{t("home.explore")} <ArrowRight size={17} /></Link><a href="#destacados" className="button-quiet"><span className="play-icon"><Play size={13} fill="currentColor" /></span> {t("home.discover")}</a></div>
          <div className="hero-proof"><div className="avatar-stack"><span>JM</span><span>AK</span><span>LS</span><span>+</span></div><div><div className="proof-stars">★★★★★</div><p>{t("home.proof")}</p></div><span className="proof-divider" /><div className="proof-stat"><strong>4.9<span>/5</span></strong><small>{t("home.ratingLabel")}</small></div></div>
        </div>
        <div className="hero-visual" aria-label="Vortex Script Store">
          <div className="visual-halo" />
          <figure className="hero-banner">
            <Image
              className="hero-banner-img"
              src="/images/vortex-hero-banner.png"
              alt={t("home.bannerAlt")}
              fill
              sizes="(max-width: 760px) 620px, (max-width: 1050px) 480px, 628px"
              priority
            />
          </figure>
        </div>
        <a className="hero-scroll" href="#destacados"><span>{t("home.scroll")}</span><ArrowDownRight size={15} /></a>
        <span className="hero-index">01 <i /> 04</span>
      </section>

      <section className="trust-strip"><span>{t("home.trust")}</span><div><span>QBCORE</span><span>QBOX</span><span>ESX</span><span>STANDALONE</span><span>FIVEM</span></div></section>

      <section className="section featured-section" id="destacados"><div className="section-heading"><div><div className="section-kicker"><span /> {t("home.featured.kicker")}</div><h2>{t("home.featured.title")}</h2><p>{t("home.featured.p")}</p></div><Link href="/catalogo" className="text-link">{t("home.featured.link")} <ArrowUpRight size={16} /></Link></div>
        <div className="product-grid">{featured.map((product) => <ProductCard key={product.slug} product={product} locale={locale} />)}</div>
        <div className="products-foot"><span>01 — 03 <i /> {t("home.featured.foot")}</span><Link href="/catalogo">{t("home.featured.footLink")} <ChevronRight size={14} /></Link></div>
      </section>

      <section className="category-section" id="categorias"><div className="section category-layout"><div className="category-intro"><div className="section-kicker"><span /> {t("home.categories.kicker")}</div><h2>{t("home.categories.title1")}<br /><span>{t("home.categories.title2")}</span></h2><p>{t("home.categories.p")}</p><Link href="/catalogo" className="button-outline">{t("home.categories.button")} <ArrowRight size={16} /></Link></div><div className="category-list">{categoryNames.map((name, index) => <Link href={`/catalogo?categoria=${encodeURIComponent(name)}`} className="category-row" key={name}><span className="category-number">0{index + 1}</span><span className="category-symbol">{categoryIcons[index]}</span><span className="category-name"><b>{categoryLabel(locale, name)}</b><small>{t(`category.detail.${name}`)}</small></span><span className="category-count">{t("home.categories.count", { count: "01" })}</span><ArrowUpRight size={17} className="category-arrow" /></Link>)}</div></div></section>

      <section className="section benefits-section"><div className="section-heading centered-heading"><div><div className="section-kicker"><span /> {t("home.benefits.kicker")}</div><h2>{t("home.benefits.title1")}<br />{t("home.benefits.title2")}</h2></div></div><div className="benefit-grid"><article><span className="benefit-icon"><Code2 size={19} /></span><h3>{t("home.benefits.1.title")}</h3><p>{t("home.benefits.1.p")}</p></article><article><span className="benefit-icon"><LockKeyhole size={19} /></span><h3>{t("home.benefits.2.title")}</h3><p>{t("home.benefits.2.p")}</p></article><article><span className="benefit-icon"><Download size={19} /></span><h3>{t("home.benefits.3.title")}</h3><p>{t("home.benefits.3.p")}</p></article></div></section>

      <section className="update-section" id="novedades"><div className="update-card"><div className="update-copy"><div className="section-kicker"><span /> {t("home.updates.kicker")}</div><h2>{t("home.updates.title1")}<br /><span>{t("home.updates.title2")}</span></h2><p>{t("home.updates.p")}</p><Link href="/catalogo" className="button-primary">{t("home.updates.button")} <ArrowRight size={16} /></Link></div><div className="update-feed">{updates.map((update, index) => <article key={index}><span className="feed-date">{update.date}</span><div><span className={index === 1 ? "feed-tag feed-new" : "feed-tag"}>{update.tag}</span><h3>{update.title}</h3><p>{update.p}</p></div><ArrowUpRight size={16} /></article>)}</div></div></section>

      <section className="section faq-section" id="soporte"><div className="faq-intro"><div className="section-kicker"><span /> {t("home.faq.kicker")}</div><h2>{t("home.faq.title1")}<br />{t("home.faq.title2")}</h2><p>{t("home.faq.p")}</p><a href="mailto:soporte@vortexscripts.com" className="text-link">{t("home.faq.link")} <ArrowUpRight size={16} /></a></div><div className="faq-list">{faqs.map((faq) => <details key={faq.q}><summary>{faq.q}<span>+</span></summary><p>{faq.a}</p></details>)}</div></section>

      <footer className="footer"><div className="footer-main"><div className="footer-brand"><Link href="/" className="brand"><Image src="/images/vortex-logo.png" alt="Vortex Scripts" width={156} height={69} /></Link><p>Power your server.<br />Define your world.</p></div><div className="footer-col"><b>{t("footer.explore")}</b><Link href="/catalogo">{t("footer.all")}</Link><Link href="/catalogo">{t("footer.frameworks")}</Link><Link href="#novedades">{t("footer.news")}</Link></div><div className="footer-col"><b>{t("footer.help")}</b><a href="#soporte">{t("footer.support")}</a><a href="mailto:soporte@vortexscripts.com">{t("footer.contact")}</a><a href="#soporte">{t("footer.faq")}</a><Link href="/admin/login">{t("footer.admin")}</Link></div><div className="footer-news"><b>{t("footer.notesTitle")}</b><p>{t("footer.notesP")}</p><a className="text-link" href={`mailto:soporte@vortexscripts.com?subject=${encodeURIComponent(t("footer.notesSubject"))}`}>{t("footer.notesLink")} <ArrowRight size={15} /></a></div></div><div className="footer-bottom"><span>© 2026 VORTEX SCRIPTS</span><span>POWER YOUR SERVER. DEFINE YOUR WORLD.</span><div><a href={`mailto:soporte@vortexscripts.com?subject=${encodeURIComponent(t("footer.privacy"))}`}>{t("footer.privacy")}</a><a href={`mailto:soporte@vortexscripts.com?subject=${encodeURIComponent(t("footer.terms"))}`}>{t("footer.terms")}</a></div></div></footer>
    </main>
  );
}
