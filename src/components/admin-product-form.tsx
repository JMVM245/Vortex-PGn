"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { Check, LoaderCircle, Plus } from "lucide-react";

const blank = { name: "", slug: "", category: "", summary: "", description: "", framework: "", priceUsd: "", imageUrl: "/images/inventory-art.svg" };

export function AdminProductForm() {
  const router = useRouter();
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [file, setFile] = useState<File | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setBusy(true); setMessage(""); setError("");
    try {
      if (!file || file.size > 200 * 1024 * 1024 || !file.name.toLowerCase().endsWith(".zip")) throw new Error("Selecciona un ZIP válido de hasta 200 MB.");
      const response = await fetch("/api/admin/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, priceUsd: Number(form.priceUsd) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo guardar.");
      await upload(`products/${result.product.id}/v1-${crypto.randomUUID()}.zip`, file, { access: "private", handleUploadUrl: "/api/admin/uploads", clientPayload: JSON.stringify({ productId: result.product.id }) });
      setMessage(`ZIP recibido para ${result.product.name}. El producto queda pendiente de revisión.`);
      setForm(blank);
      setFile(null);
      formElement.reset();
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar el producto.");
    } finally { setBusy(false); }
  }

  return <form className="admin-product-form" onSubmit={submit}><div className="admin-form-heading"><div><div className="section-kicker"><span /> NUEVO RECURSO</div><h2>Agregar script al catálogo</h2></div><span className="draft-badge">ZIP PRIVADO · REVISIÓN REQUERIDA</span></div><div className="admin-form-grid"><label>Nombre<input required minLength={3} maxLength={180} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Vortex Inventory" /></label><label>Slug de la URL<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="vortex-inventory" /></label><label>Categoría<input required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Sistemas" /></label><label>Framework<input required value={form.framework} onChange={(e) => setForm({ ...form, framework: e.target.value })} placeholder="QBCore · Qbox" /></label><label>Precio USD<input required type="number" min="0.50" max="10000" step="0.01" value={form.priceUsd} onChange={(e) => setForm({ ...form, priceUsd: e.target.value })} placeholder="24.99" /></label><label>Ilustración<select value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}><option value="/images/inventory-art.svg">Inventory</option><option value="/images/dispatch-art.svg">Dispatch</option><option value="/images/medic-art.svg">Medic</option><option value="/images/garage-art.svg">Garage</option></select></label><label className="admin-form-wide">Resumen<input required minLength={10} maxLength={300} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} placeholder="Resumen corto para el catálogo" /></label><label className="admin-form-wide">Descripción<textarea required minLength={20} maxLength={10000} rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe el recurso y lo que incluye" /></label><label className="admin-form-wide">Archivo ZIP (máximo 200 MB)<input required type="file" accept=".zip,application/zip,application/x-zip-compressed" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label></div>{error && <p role="alert" className="checkout-error">{error}</p>}{message && <p className="admin-success"><Check size={15} />{message}</p>}<div className="admin-form-foot"><p>El ZIP se sube a un almacén privado de Vercel Blob. El recurso queda en revisión y no se vende todavía.</p><button className="button-primary" disabled={busy}>{busy ? <><LoaderCircle size={15} className="spin" /> Subiendo…</> : <><Plus size={15} /> Crear y subir ZIP</>}</button></div></form>;
}
