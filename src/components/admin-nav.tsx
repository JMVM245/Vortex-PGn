"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CreditCard, KeyRound, LayoutGrid, ReceiptText } from "lucide-react";

const tabs = [
  { href: "/admin", label: "Productos", icon: LayoutGrid, exact: true },
  { href: "/admin/pedidos", label: "Pedidos", icon: ReceiptText, exact: false },
  { href: "/admin/pagos", label: "Métodos de pago", icon: CreditCard, exact: false },
  { href: "/admin/llaves", label: "Keys", icon: KeyRound, exact: false },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="admin-nav" aria-label="Secciones de administración">
      {tabs.map((tab) => {
        const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
        const Icon = tab.icon;
        return (
          <Link key={tab.href} href={tab.href} className={active ? "admin-nav-tab active" : "admin-nav-tab"}>
            <Icon size={15} /> {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
