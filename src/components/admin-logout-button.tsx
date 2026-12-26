"use client";

export function AdminLogoutButton() {
  return <button className="admin-logout" onClick={async () => { await fetch("/api/admin/logout", { method: "POST" }); window.location.assign("/admin/login"); }}>Cerrar sesión</button>;
}
