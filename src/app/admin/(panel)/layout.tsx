import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { AdminLogoutButton } from "@/components/admin-logout-button";
import { AdminNav } from "@/components/admin-nav";
import { hasAdminSession } from "@/lib/admin-auth";

export default async function AdminPanelLayout({ children }: { children: ReactNode }) {
  if (!(await hasAdminSession())) redirect("/admin/login");
  return (
    <main className="admin-page">
      <header className="admin-topbar">
        <Link href="/" aria-label="Volver a la tienda"><Image className="brand-logo" src="/images/vortex-logo.png" alt="Vortex Scripts" width={118} height={52} /></Link>
        <div className="admin-top-actions">
          <Link href="/" className="admin-store-link">Ver tienda</Link>
          <span><ShieldCheck size={15} /> Sesión protegida</span>
          <AdminLogoutButton />
        </div>
      </header>
      <div className="admin-content">
        <AdminNav />
        {children}
      </div>
    </main>
  );
}
