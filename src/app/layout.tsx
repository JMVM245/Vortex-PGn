import type { Metadata } from "next";
import "./globals.css";
import "./account.css";
import { localeMeta } from "@/lib/i18n/config";
import { translator } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = translator(locale);
  return {
    metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
    title: { default: t("home.metaTitle"), template: "%s | VORTEX SCRIPTS" },
    description: t("home.metaDescription"),
    openGraph: {
      title: "VORTEX SCRIPTS — Power your server. Define your world.",
      description: t("home.ogDescription"),
      type: "website",
      locale: localeMeta[locale].ogLocale,
    },
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  return <html lang={localeMeta[locale].htmlLang}><body>{children}</body></html>;
}
