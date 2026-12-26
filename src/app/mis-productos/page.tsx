import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, BookOpen, Clock3, Download } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { ClaimKeyForm } from "@/components/claim-key-form";
import { CopyKeyButton } from "@/components/copy-key-button";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/order-constants";
import { translator } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = translator(await getLocale());
  return { title: t("library.metaTitle") };
}

export const dynamic = "force-dynamic";

async function loadLibrary(userId: string) {
  const [claimed, unclaimedCount, reviewCount] = await Promise.all([
    prisma.productKey.findMany({
      where: { status: "CLAIMED", order: { userId, status: "PAID" } },
      orderBy: { claimedAt: "desc" },
      select: {
        id: true,
        code: true,
        claimedAt: true,
        product: {
          select: {
            name: true,
            slug: true,
            imageUrl: true,
            version: true,
            versions: { orderBy: { createdAt: "desc" }, take: 1, select: { version: true } },
          },
        },
        order: { select: { id: true } },
      },
    }),
    prisma.productKey.count({ where: { status: "ASSIGNED", order: { userId, status: "PAID" } } }),
    prisma.order.count({ where: { userId, status: "PAYMENT_REVIEW" } }),
  ]);
  return { claimed, unclaimedCount, reviewCount };
}

export default async function LibraryPage() {
  const user = await requireUser("/mis-productos");
  const locale = await getLocale();
  const t = translator(locale);
  let data: Awaited<ReturnType<typeof loadLibrary>> = { claimed: [], unclaimedCount: 0, reviewCount: 0 };
  let dbReady = true;
  try {
    data = await loadLibrary(user.id);
  } catch {
    dbReady = false;
  }

  return (
    <main>
      <SiteHeader />
      <div className="account-wrap">
        <div className="account-head">
          <div>
            <div className="section-kicker"><span /> {t("library.kicker")}</div>
            <h1>{t("library.title")}</h1>
            <p>{t("library.greeting", { name: user.name })}</p>
          </div>
          <div className="account-head-actions">
            <Link href="/mis-pedidos" className="button-outline">{t("library.myOrders")} <ArrowUpRight size={15} /></Link>
          </div>
        </div>

        {!dbReady && <div className="admin-warning" role="status">{t("db.warning")}</div>}

        <ClaimKeyForm locale={locale} />

        {data.unclaimedCount > 0 && (
          <div className="library-alert" role="status">
            <Clock3 size={15} /> {t("library.unclaimedBefore")} <b>{data.unclaimedCount}</b> {t(data.unclaimedCount === 1 ? "library.unclaimedAfter.one" : "library.unclaimedAfter.other")}
            <Link href="/mis-pedidos" className="text-link">{t("library.goOrders")} <ArrowUpRight size={13} /></Link>
          </div>
        )}
        {data.reviewCount > 0 && (
          <div className="library-alert" role="status">
            <Clock3 size={15} /> {t("library.reviewBefore")} <b>{data.reviewCount}</b> {t(data.reviewCount === 1 ? "library.reviewAfter.one" : "library.reviewAfter.other")}
            <Link href="/mis-pedidos" className="text-link">{t("library.viewOrders")} <ArrowUpRight size={13} /></Link>
          </div>
        )}

        <section className="library-section">
          <div className="section-heading library-heading">
            <div>
              <div className="section-kicker"><span /> {t("library.sectionKicker")}</div>
              <h2>{t("library.sectionTitle")}</h2>
            </div>
            <span className="admin-product-total">{data.claimed.length} {t(data.claimed.length === 1 ? "library.productCount.one" : "library.productCount.other")}</span>
          </div>

          {data.claimed.length === 0 ? (
            <div className="account-empty library-empty">
              <BookOpen size={24} />
              <h2>{t("library.emptyTitle")}</h2>
              <p>{t("library.emptyP")}</p>
              <ol className="library-steps">
                <li><b>1.</b> {t("library.step1")}</li>
                <li><b>2.</b> {t("library.step2")}</li>
                <li><b>3.</b> {t("library.step3")}</li>
                <li><b>4.</b> {t("library.step4")}</li>
              </ol>
              <Link href="/catalogo" className="button-primary">{t("library.explore")} <ArrowUpRight size={15} /></Link>
            </div>
          ) : (
            <div className="library-grid">
              {data.claimed.map((key) => {
                const latest = key.product.versions[0];
                const version = latest?.version ?? key.product.version;
                const hasLocalArt = Boolean(key.product.imageUrl?.startsWith("/images/"));
                return (
                  <article className="library-card" key={key.id}>
                    <div className="library-art">
                      {hasLocalArt ? (
                        <Image src={key.product.imageUrl as string} alt={t("common.illustration", { name: key.product.name })} fill sizes="(max-width: 760px) 100vw, 360px" className="library-art-img" />
                      ) : (
                        <span className="library-art-letter">{key.product.name.slice(0, 1)}</span>
                      )}
                      <span className="product-label">{t("library.claimedLabel")}</span>
                    </div>
                    <div className="library-card-body">
                      <div className="product-meta"><span>VORTEX SCRIPTS</span><span>v{version}</span></div>
                      <h3>{key.product.name}</h3>
                      <div className="library-key-row">
                        <code>{key.code}</code>
                        <CopyKeyButton code={key.code} locale={locale} />
                      </div>
                      <small className="library-claimed">{t("library.claimedOn", { date: key.claimedAt ? formatDateTime(key.claimedAt, locale) : "—" })}</small>
                      <div className="library-card-actions">
                        {latest ? (
                          <a href={`/api/library/${key.id}/download`} className="button-primary library-download"><Download size={15} /> {t("library.download")}</a>
                        ) : (
                          <span className="library-pending"><Clock3 size={14} /> {t("library.pending")}</span>
                        )}
                        {key.order && (
                          <Link href={`/mis-pedidos/${key.order.id}`} className="text-link">{t("library.openChat")} <ArrowUpRight size={13} /></Link>
                        )}
                      </div>
                      {!latest && <p className="library-hint">{t("library.hint")}</p>}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
