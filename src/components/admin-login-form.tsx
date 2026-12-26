"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, LoaderCircle, LockKeyhole } from "lucide-react";

export function AdminLoginForm() {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo iniciar sesión.");
      window.location.assign("/admin");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo iniciar sesión.");
      setBusy(false);
    }
  }

  return <form className="admin-login-form" onSubmit={submit}><label htmlFor="admin-password">Contraseña de administrador</label><div className="admin-password-field"><LockKeyhole size={16} /><input id="admin-password" type="password" autoComplete="current-password" minLength={16} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Escribe la contraseña" /></div>{error && <p role="alert" className="checkout-error">{error}</p>}<button type="submit" className="button-primary" disabled={busy}>{busy ? <><LoaderCircle size={15} className="spin" /> Verificando…</> : <>Entrar al panel <ArrowRight size={15} /></>}</button><small>La contraseña se verifica en el servidor. La sesión usa una cookie HttpOnly.</small></form>;
}
