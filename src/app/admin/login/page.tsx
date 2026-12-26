import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin-login-form";
import { hasAdminSession } from "@/lib/admin-auth";

export const metadata: Metadata = { title: "Acceso administrativo" };

export default async function AdminLoginPage() {
  if (await hasAdminSession()) redirect("/admin");
  return <main className="admin-gate"><Link href="/" className="admin-login-brand"><Image className="brand-logo" src="/images/vortex-logo.png" alt="Vortex Scripts" width={170} height={75} /></Link><section className="admin-login-card"><div className="section-kicker"><span /> ACCESO RESTRINGIDO</div><h1>Panel de control</h1><p>Inicia sesión para gestionar el catálogo Vortex.</p><AdminLoginForm /></section><Link href="/" className="admin-back">← Volver a la tienda</Link></main>;
}
