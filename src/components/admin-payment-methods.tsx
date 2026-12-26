"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, LoaderCircle, Pencil, Plus, Trash2, X } from "lucide-react";

export type AdminPaymentMethod = {
  id: string;
  name: string;
  accountInfo: string;
  instructions: string | null;
  active: boolean;
  sortOrder: number;
};

type FormState = { name: string; accountInfo: string; instructions: string; active: boolean; sortOrder: string };
const blank: FormState = { name: "", accountInfo: "", instructions: "", active: true, sortOrder: "0" };

export function AdminPaymentMethods({ initial }: { initial: AdminPaymentMethod[] }) {
  const router = useRouter();
  const [methods, setMethods] = useState(initial);
  const [form, setForm] = useState<FormState>(blank);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<FormState>(blank);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    setMethods(initial);
  }, [initial]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("create");
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/payment-methods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, sortOrder: Number(form.sortOrder) || 0, instructions: form.instructions.trim() || null }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "No se pudo guardar el método.");
      setForm(blank);
      setMessage("Método de pago agregado. Ya está disponible en los chats de compra.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar el método.");
    } finally {
      setBusy("");
    }
  }

  async function update(id: string) {
    setBusy(`edit-${id}`);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/payment-methods/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...editForm, sortOrder: Number(editForm.sortOrder) || 0, instructions: editForm.instructions.trim() || null }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "No se pudo actualizar el método.");
      setEditingId(null);
      setMessage("Método actualizado.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo actualizar el método.");
    } finally {
      setBusy("");
    }
  }

  async function toggle(method: AdminPaymentMethod) {
    setBusy(`toggle-${method.id}`);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/payment-methods/${method.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !method.active }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "No se pudo cambiar el estado.");
      setMessage(method.active ? `«${method.name}» quedó oculto para los clientes.` : `«${method.name}» está activo.`);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo cambiar el estado.");
    } finally {
      setBusy("");
    }
  }

  async function remove(method: AdminPaymentMethod) {
    if (!window.confirm(`¿Eliminar el método de pago «${method.name}»? Los pedidos anteriores conservarán el historial en su chat.`)) return;
    setBusy(`delete-${method.id}`);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/payment-methods/${method.id}`, { method: "DELETE" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "No se pudo eliminar el método.");
      setMessage("Método eliminado.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo eliminar el método.");
    } finally {
      setBusy("");
    }
  }

  function startEdit(method: AdminPaymentMethod) {
    setEditingId(method.id);
    setEditForm({ name: method.name, accountInfo: method.accountInfo, instructions: method.instructions ?? "", active: method.active, sortOrder: String(method.sortOrder) });
    setError("");
    setMessage("");
  }

  return (
    <div className="admin-payments">
      <form className="admin-product-form" onSubmit={create}>
        <div className="admin-form-heading">
          <div>
            <div className="section-kicker"><span /> NUEVO MÉTODO DE PAGO</div>
            <h2>Agregar opción de pago</h2>
          </div>
          <span className="draft-badge">VISIBLE EN EL CHAT DE COMPRA</span>
        </div>
        <div className="admin-form-grid">
          <label>Nombre<input required minLength={2} maxLength={100} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Nequi, PayPal, Bancolombia…" /></label>
          <label>Orden de aparición<input type="number" min={0} max={999} value={form.sortOrder} onChange={(event) => setForm({ ...form, sortOrder: event.target.value })} placeholder="0" /></label>
          <label className="admin-form-wide">Datos de pago (titular, número, enlace, correo…)<textarea required minLength={2} maxLength={2000} rows={3} value={form.accountInfo} onChange={(event) => setForm({ ...form, accountInfo: event.target.value })} placeholder="Ej.: Nequi · Titular: Vortex Scripts · Número: 300 000 0000" /></label>
          <label className="admin-form-wide">Instrucciones adicionales (opcional)<textarea maxLength={2000} rows={3} value={form.instructions} onChange={(event) => setForm({ ...form, instructions: event.target.value })} placeholder="Ej.: Envía el comprobante por el chat y espera la confirmación de un administrador." /></label>
          <label className="admin-checkbox"><input type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} /> Activo (visible para los clientes)</label>
        </div>
        {error && <p className="checkout-error" role="alert">{error}</p>}
        {message && <p className="admin-success"><Check size={15} /> {message}</p>}
        <div className="admin-form-foot">
          <p>Los clientes verán este método en el chat de su pedido y podrán elegirlo para recibir estos datos.</p>
          <button className="button-primary" disabled={busy === "create"}>{busy === "create" ? <><LoaderCircle size={15} className="spin" /> Guardando…</> : <><Plus size={15} /> Agregar método</>}</button>
        </div>
      </form>

      <section className="admin-products">
        <div className="admin-form-heading">
          <div>
            <div className="section-kicker"><span /> CONFIGURACIÓN</div>
            <h2>Métodos de pago</h2>
          </div>
          <span className="admin-product-total">{methods.length} EN POSTGRESQL</span>
        </div>
        {methods.length === 0 ? (
          <div className="admin-empty">Todavía no hay métodos de pago. Agrega al menos uno para que los clientes puedan pagar desde el chat.</div>
        ) : (
          <div className="admin-method-list">
            {methods.map((method) => (
              <article key={method.id} className={method.active ? "admin-method-card" : "admin-method-card inactive"}>
                {editingId === method.id ? (
                  <div className="admin-method-edit">
                    <div className="admin-form-grid">
                      <label>Nombre<input value={editForm.name} maxLength={100} onChange={(event) => setEditForm({ ...editForm, name: event.target.value })} /></label>
                      <label>Orden<input type="number" min={0} max={999} value={editForm.sortOrder} onChange={(event) => setEditForm({ ...editForm, sortOrder: event.target.value })} /></label>
                      <label className="admin-form-wide">Datos de pago<textarea rows={3} value={editForm.accountInfo} maxLength={2000} onChange={(event) => setEditForm({ ...editForm, accountInfo: event.target.value })} /></label>
                      <label className="admin-form-wide">Instrucciones<textarea rows={2} value={editForm.instructions} maxLength={2000} onChange={(event) => setEditForm({ ...editForm, instructions: event.target.value })} /></label>
                      <label className="admin-checkbox"><input type="checkbox" checked={editForm.active} onChange={(event) => setEditForm({ ...editForm, active: event.target.checked })} /> Activo</label>
                    </div>
                    <div className="admin-actions-row">
                      <button type="button" className="button-primary" disabled={Boolean(busy)} onClick={() => update(method.id)}>{busy === `edit-${method.id}` ? <LoaderCircle size={15} className="spin" /> : <Check size={15} />} Guardar cambios</button>
                      <button type="button" className="button-quiet" onClick={() => setEditingId(null)}><X size={15} /> Cancelar</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="admin-method-head">
                      <div>
                        <h3>{method.name} <span className={method.active ? "status-badge tone-paid" : "status-badge tone-muted"}>{method.active ? "Activo" : "Oculto"}</span></h3>
                        <pre>{method.accountInfo}</pre>
                        {method.instructions && <p>{method.instructions}</p>}
                      </div>
                      <div className="admin-method-actions">
                        <button type="button" className="copy-button" disabled={Boolean(busy)} onClick={() => toggle(method)}>{busy === `toggle-${method.id}` ? <LoaderCircle size={13} className="spin" /> : <Check size={13} />} {method.active ? "Ocultar" : "Activar"}</button>
                        <button type="button" className="copy-button" onClick={() => startEdit(method)}><Pencil size={13} /> Editar</button>
                        <button type="button" className="copy-button danger" disabled={Boolean(busy)} onClick={() => remove(method)}>{busy === `delete-${method.id}` ? <LoaderCircle size={13} className="spin" /> : <Trash2 size={13} />} Eliminar</button>
                      </div>
                    </div>
                  </>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
