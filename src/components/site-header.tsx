import { getCurrentUser } from "@/lib/auth";
import { getLocale } from "@/lib/i18n/server";
import { SiteHeaderClient } from "@/components/site-header-client";

export async function SiteHeader() {
  const [user, locale] = await Promise.all([getCurrentUser(), getLocale()]);
  return (
    <SiteHeaderClient
      locale={locale}
      user={
        user
          ? { name: user.name, discordUsername: user.discordUsername, avatarUrl: user.avatarUrl }
          : null
      }
    />
  );
}
