"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";

type Props = { product: { id: string; name: string; summary: string; description: string; framework: string; priceUsdCents: number } };

export function AdminProductActions({ product }: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<"idle" | "edit" | "delete">("idle");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(method: "PATCH" | "DELETE", body?: object) {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/admin/products/${product.id}`, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "No se pudo completar la acción.");
      setMode("idle");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo completar la acción.");
    } finally { setBusy(false); }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    void send("PATCH", { ...data, priceUsd: Number(data.priceUsd) });
  }

  return <div>
    {mode === "idle" && <div style={{ display: "flex", gap: 8 }}>
      <button type="button" className="draft-badge" onClick={() => setMode("edit")}><Pencil size={13} /> Editar</button>
      <button type="button" className="draft-badge" onClick={() => setMode("delete")}><Trash2 size={13} /> Eliminar</button>
    </div>}
    {mode === "delete" && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <span>¿Eliminar definitivamente?</span>
      <button type="button" className="draft-badge" disabled={busy} onClick={() => send("DELETE")}>Sí, eliminar</button>
      <button type="button" className="draft-badge" disabled={busy} onClick={() => { setMode("idle"); setError(""); }}>Cancelar</button>
    </div>}
    {mode === "edit" && <form className="admin-product-form" onSubmit={save} style={{ minWidth: 280 }}>
      <div className="admin-form-grid">
        <label className="admin-form-wide">Nombre<input name="name" required minLength={3} maxLength={180} defaultValue={product.name} /></label>
        <label>Precio USD<input name="priceUsd" type="number" required min="0.50" max="10000" step="0.01" defaultValue={product.priceUsdCents / 100} /></label>
        <label>Framework<input name="framework" required minLength={2} maxLength={80} defaultValue={product.framework} /></label>
        <label className="admin-form-wide">Resumen<input name="summary" required minLength={10} maxLength={300} defaultValue={product.summary} /></label>
        <label className="admin-form-wide">Descripción<textarea name="description" required minLength={20} maxLength={10000} rows={4} defaultValue={product.description} /></label>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button className="button-primary" disabled={busy}>{busy ? "Guardando…" : "Guardar"}</button>
        <button type="button" className="draft-badge" disabled={busy} onClick={() => { setMode("idle"); setError(""); }}>Cancelar</button>
      </div>
    </form>}
    {error && <p role="alert" className="checkout-error">{error}</p>}
  </div>;
}
