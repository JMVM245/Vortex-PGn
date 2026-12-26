"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpRight, LogIn, LogOut, Menu, Package, ReceiptText, Search, X } from "lucide-react";
import { LanguageSwitcher } from "@/components/language-switcher";
import type { Locale } from "@/lib/i18n/config";
import { translator } from "@/lib/i18n/dictionaries";

type HeaderUser = { name: string; discordUsername: string | null; avatarUrl: string | null } | null;

export function SiteHeaderClient({ user, locale }: { user: HeaderUser; locale: Locale }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const t = translator(locale);
  const displayName = user?.discordUsername ? `@${user.discordUsername}` : user?.name ?? "";
  const isCatalog = pathname.startsWith("/catalogo");
  const isOrders = pathname.startsWith("/mis-pedidos");
  const isLibrary = pathname.startsWith("/mis-productos");
  const close = () => setOpen(false);

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="brand" aria-label={t("nav.home")} onClick={close}><Image className="brand-logo" src="/images/vortex-logo.png" alt="Vortex Scripts" width={125} height={55} priority /></Link>
        <nav className={open ? "nav-links nav-open" : "nav-links"} aria-label={t("nav.primary")}>
          <Link href="/catalogo" onClick={close} className={isCatalog ? "active" : undefined} aria-current={isCatalog ? "page" : undefined}>{t("nav.store")}</Link>
          <Link href="/#categorias" onClick={close}>{t("nav.categories")}</Link>
          <Link href="/#novedades" onClick={close}>{t("nav.news")}</Link>
          <Link href="/#soporte" onClick={close}>{t("nav.support")}</Link>
          {user && <Link href="/mis-productos" className={isLibrary ? "nav-mobile-only active" : "nav-mobile-only"} onClick={close} aria-current={isLibrary ? "page" : undefined}>{t("nav.myProducts")}</Link>}
          {user && <Link href="/mis-pedidos" className={isOrders ? "nav-mobile-only active" : "nav-mobile-only"} onClick={close} aria-current={isOrders ? "page" : undefined}>{t("nav.myOrders")}</Link>}
        </nav>
        <div className="header-actions">
          <button className="icon-button search-button" aria-label={t("nav.search")} onClick={() => location.assign("/catalogo")}><Search size={18} /></button>
          <LanguageSwitcher locale={locale} />
          {user ? (
            <>
              <Link href="/mis-productos" className={isLibrary ? "cart-button header-library active" : "cart-button header-library"} aria-label={t("nav.myProducts")} aria-current={isLibrary ? "page" : undefined}><Package size={14} /><span>{t("nav.myProducts")}</span></Link>
              <Link href="/mis-pedidos" className={isOrders ? "icon-button header-orders active" : "icon-button header-orders"} aria-label={t("nav.myOrders")} title={t("nav.myOrders")} aria-current={isOrders ? "page" : undefined}><ReceiptText size={17} /></Link>
              <div className="user-chip" title={displayName}>
                {user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.avatarUrl} alt="" className="user-avatar" referrerPolicy="no-referrer" />
                ) : (
                  <span className="user-avatar user-avatar-fallback">{user.name.slice(0, 1).toUpperCase()}</span>
                )}
                <span className="user-chip-name">{displayName}</span>
              </div>
              <form action="/api/auth/logout" method="post" className="logout-form">
                <button type="submit" className="icon-button logout-button" aria-label={t("nav.logout")} title={t("nav.logout")}><LogOut size={17} /></button>
              </form>
            </>
          ) : (
            <Link href="/login" className="cart-button header-login"><LogIn size={14} /><span>{t("nav.login")}</span></Link>
          )}
          <Link href="/catalogo" className="cart-button header-explore" aria-label={t("nav.exploreAria")}><span>{t("nav.explore")}</span><ArrowUpRight size={15} /></Link>
          <button className="menu-button" aria-label={open ? t("nav.menuClose") : t("nav.menuOpen")} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={21} /> : <Menu size={21} />}</button>
        </div>
      </div>
    </header>
  );
}
