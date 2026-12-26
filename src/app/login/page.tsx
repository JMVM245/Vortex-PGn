import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CreditCard, Download, KeyRound, MessageSquareText, ShieldCheck, TriangleAlert } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { DiscordIcon } from "@/components/discord-icon";
import { getCurrentUser, safeNextPath } from "@/lib/auth";
import { discordConfigured, discordRedirectUri } from "@/lib/discord";
import { translator } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = translator(await getLocale());
  return { title: t("login.metaTitle") };
}

export const dynamic = "force-dynamic";

const errorKeys = ["discord_no_configurado", "discord_cancelado", "discord_estado", "base_datos", "discord_fallo"] as const;

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const locale = await getLocale();
  const t = translator(locale);
  const target = safeNextPath(next);
  const user = await getCurrentUser();
  if (user) redirect(target);
  const configured = discordConfigured();
  const message = error
    ? (errorKeys as readonly string[]).includes(error)
      ? t(`login.err.${error}`)
      : t("login.err.generic")
    : "";

  const steps = [
    { number: "01", title: t("login.step1.title"), detail: t("login.step1.detail"), icon: MessageSquareText },
    { number: "02", title: t("login.step2.title"), detail: t("login.step2.detail"), icon: CreditCard },
    { number: "03", title: t("login.step3.title"), detail: t("login.step3.detail"), icon: KeyRound },
  ];

  return (
    <main className="login-main">
      <SiteHeader />
      <section className="login-wrap">
        <div className="login-shell">
          <div className="login-card">
            <span className="login-badge"><DiscordIcon size={14} /> {t("login.badge")}</span>
            <div className="section-kicker"><span /> {t("login.kicker")}</div>
            <h1>{t("login.title1")} <span>{t("login.title2")}</span></h1>
            <p className="login-lede">{t("login.lede")}</p>
            {message && <p className="login-error" role="alert"><TriangleAlert size={14} /> {message}</p>}
            {configured ? (
              <a className="button-primary login-discord-button" href={`/api/auth/discord?next=${encodeURIComponent(target)}`}>
                <DiscordIcon size={19} /> {t("login.continue")}
              </a>
            ) : (
              <div className="login-config-warning" role="status">
                <b>{t("login.warningTitle")}</b>
                <p>{t("login.warningP1")} <code>DISCORD_CLIENT_ID</code>, <code>DISCORD_CLIENT_SECRET</code> {t("login.warningP2")} <code>APP_URL</code> {t("login.warningP3")} <code>.env</code> {t("login.warningP4")}</p>
                <code className="login-redirect">{discordRedirectUri()}</code>
              </div>
            )}
            <div className="login-divider"><span>{t("login.secure")}</span></div>
            <div className="login-trust login-trust-inline">
              <span><ShieldCheck size={14} /> {t("login.trust1")}</span>
              <span><KeyRound size={14} /> {t("login.trust2")}</span>
            </div>
            <Link href="/catalogo" className="text-link login-back"><ArrowLeft size={14} /> {t("login.back")}</Link>
          </div>

          <aside className="login-showcase" aria-label={t("login.showcaseAria")}>
            <span className="login-showcase-orb orb-a" aria-hidden="true" />
            <span className="login-showcase-orb orb-b" aria-hidden="true" />
            <div className="section-kicker"><span /> {t("login.showcaseKicker")}</div>
            <h2>{t("login.showcaseTitle1")}<br /><span>{t("login.showcaseTitle2")}</span></h2>
            <p>{t("login.showcaseP")}</p>
            <ol className="login-steps">
              {steps.map((step) => {
                const Icon = step.icon;
                return (
                  <li key={step.number}>
                    <span className="login-step-num">{step.number}</span>
                    <div><b>{step.title}</b><small>{step.detail}</small></div>
                    <Icon size={16} aria-hidden="true" />
                  </li>
                );
              })}
            </ol>
            <div className="login-trust">
              <span><ShieldCheck size={14} /> {t("login.trust3")}</span>
              <span><Download size={14} /> {t("login.trust4")}</span>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
