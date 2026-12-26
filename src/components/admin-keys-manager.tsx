"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Ban, Check, KeyRound, LoaderCircle, Plus, Sparkles, Trash2 } from "lucide-react";

export type AdminKeyProduct = {
  id: string;
  name: string;
  slug: string;
  available: number;
  assigned: number;
  claimed: number;
  revoked: number;
  total: number;
};

export type AdminKeyRow = {
  id: string;
  code: string;
  productName: string;
  status: "AVAILABLE" | "ASSIGNED" | "CLAIMED" | "REVOKED";
  orderId: string | null;
  customer: string | null;
  createdAt: string;
  claimedAt: string | null;
};

const statusLabels: Record<AdminKeyRow["status"], string> = {
  AVAILABLE: "Disponible",
  ASSIGNED: "Entregada",
  CLAIMED: "Reclamada",
  REVOKED: "Revocada",
};

export function AdminKeysManager({ products, keys }: { products: AdminKeyProduct[]; keys: AdminKeyRow[] }) {
  const router = useRouter();
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [manualKeys, setManualKeys] = useState("");
  const [count, setCount] = useState("10");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [productFilter, setProductFilter] = useState("all");

  useEffect(() => {
    if (!products.some((product) => product.id === productId)) setProductId(products[0]?.id ?? "");
  }, [products, productId]);

  const visibleKeys = keys.filter((key) => (statusFilter === "all" || key.status === statusFilter) && (productFilter === "all" || key.productName === productFilter));
  const productNames = [...new Set(keys.map((key) => key.productName))];
  const selectedProduct = products.find((product) => product.id === productId);

  async function addManual(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!productId) return;
    setBusy("manual");
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, keys: manualKeys }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "No se pudieron agregar las keys.");
      setManualKeys("");
      setMessage(`Keys agregadas: ${result.created}. Omitidas por duplicadas o inválidas: ${result.skipped}.`);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudieron agregar las keys.");
    } finally {
      setBusy("");
    }
  }

  async function generate() {
    if (!productId) return;
    const parsed = Number(count);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 50) {
      setError("Indica una cantidad entre 1 y 50.");
      return;
    }
    setBusy("generate");
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, count: parsed }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "No se pudieron generar las keys.");
      setMessage(`Se generaron ${result.created} keys disponibles para ${selectedProduct?.name ?? "el producto"}.`);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudieron generar las keys.");
    } finally {
      setBusy("");
    }
  }

  async function keyAction(key: AdminKeyRow, action: "delete" | "revoke") {
    const question = action === "delete"
      ? `¿Eliminar la key disponible ${key.code}?`
      : `¿Revocar la key ${key.code} de ${key.productName}? El cliente ya no podrá reclamarla ni descargarla.`;
    if (!window.confirm(question)) return;
    setBusy(`${action}-${key.id}`);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/keys/${key.id}`, { method: action === "delete" ? "DELETE" : "PATCH" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "No se pudo completar la acción.");
      setMessage(action === "delete" ? "Key eliminada." : "Key revocada.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo completar la acción.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="admin-keys">
      <form className="admin-product-form" onSubmit={addManual}>
        <div className="admin-form-heading">
          <div>
            <div className="section-kicker"><span /> INVENTARIO DE KEYS</div>
            <h2>Agregar keys a un producto</h2>
          </div>
          <span className="draft-badge">SI NO HAY STOCK, SE GENERA AL CONFIRMAR</span>
        </div>
        {products.length === 0 ? (
          <p className="admin-empty">No hay productos en PostgreSQL todavía. Agrega productos o crea un pedido para sincronizar el catálogo.</p>
        ) : (
          <>
            <div className="admin-form-grid">
              <label className="admin-form-wide">
                Producto
                <select value={productId} onChange={(event) => setProductId(event.target.value)}>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} · {product.available} disponibles / {product.total} en total
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-form-wide">
                Keys manuales (una por línea, opcional)
                <textarea rows={4} value={manualKeys} onChange={(event) => setManualKeys(event.target.value)} placeholder={"VRTX-AAAAA-BBBBB-CCCCC-DDDDD\nO cualquier key de tu proveedor"} maxLength={30000} />
              </label>
            </div>
            <div className="admin-keys-actions">
              <p>Si un pedido se confirma y el producto no tiene keys disponibles, el sistema genera una automáticamente. También puedes cargar keys propias o generar stock por adelantado.</p>
              <div className="admin-keys-buttons">
                <label className="admin-key-count">
                  Cantidad
                  <input type="number" min={1} max={50} value={count} onChange={(event) => setCount(event.target.value)} />
                </label>
                <button type="button" className="button-outline" disabled={Boolean(busy) || !productId} onClick={generate}>
                  {busy === "generate" ? <LoaderCircle size={15} className="spin" /> : <Sparkles size={15} />} Generar stock
                </button>
                <button type="submit" className="button-primary" disabled={Boolean(busy) || !productId || !manualKeys.trim()}>
                  {busy === "manual" ? <LoaderCircle size={15} className="spin" /> : <Plus size={15} />} Agregar keys
                </button>
              </div>
            </div>
          </>
        )}
        {error && <p className="checkout-error" role="alert">{error}</p>}
        {message && <p className="admin-success"><Check size={15} /> {message}</p>}
      </form>

      <section className="admin-products">
        <div className="admin-form-heading">
          <div>
            <div className="section-kicker"><span /> STOCK Y ENTREGAS</div>
            <h2>Keys registradas</h2>
          </div>
          <span className="admin-product-total">{visibleKeys.length} DE {keys.length}</span>
        </div>
        {keys.length === 0 ? (
          <div className="admin-empty">Todavía no hay keys. Genera stock o agrega keys manuales arriba. Al confirmar un pago también se crean automáticamente.</div>
        ) : (
          <>
            <div className="admin-filter-row">
              <label>Estado
                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                  <option value="all">Todos</option>
                  <option value="AVAILABLE">Disponibles</option>
                  <option value="ASSIGNED">Entregadas</option>
                  <option value="CLAIMED">Reclamadas</option>
                  <option value="REVOKED">Revocadas</option>
                </select>
              </label>
              <label>Producto
                <select value={productFilter} onChange={(event) => setProductFilter(event.target.value)}>
                  <option value="all">Todos</option>
                  {productNames.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
              </label>
            </div>
            {visibleKeys.length === 0 ? (
              <div className="admin-empty">No hay keys con esos filtros.</div>
            ) : (
              <div className="admin-table-wrap">
                <table>
                  <thead>
                    <tr><th>KEY</th><th>PRODUCTO</th><th>ESTADO</th><th>CLIENTE / PEDIDO</th><th>FECHA</th><th>ACCIÓN</th></tr>
                  </thead>
                  <tbody>
                    {visibleKeys.map((key) => (
                      <tr key={key.id}>
                        <td><code className="admin-key-code">{key.code}</code></td>
                        <td>{key.productName}</td>
                        <td><span className={`status-badge tone-${key.status === "AVAILABLE" ? "pending" : key.status === "CLAIMED" ? "paid" : key.status === "REVOKED" ? "danger" : "review"}`}>{statusLabels[key.status]}</span></td>
                        <td>{key.orderId ? <>{key.customer ?? "Cliente"}<small><Link href={`/admin/pedidos/${key.orderId}`}>Ver pedido</Link></small></> : <small>Sin asignar</small>}</td>
                        <td><small>{new Date(key.createdAt).toLocaleDateString("es-CO", { timeZone: "America/Bogota" })}</small></td>
                        <td>
                          {key.status === "AVAILABLE" && (
                            <button type="button" className="copy-button danger" disabled={Boolean(busy)} onClick={() => keyAction(key, "delete")}>
                              {busy === `delete-${key.id}` ? <LoaderCircle size={13} className="spin" /> : <Trash2 size={13} />} Eliminar
                            </button>
                          )}
                          {(key.status === "ASSIGNED" || key.status === "CLAIMED") && (
                            <button type="button" className="copy-button danger" disabled={Boolean(busy)} onClick={() => keyAction(key, "revoke")}>
                              {busy === `revoke-${key.id}` ? <LoaderCircle size={13} className="spin" /> : <Ban size={13} />} Revocar
                            </button>
                          )}
                          {key.status === "REVOKED" && <small>—</small>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>
      <p className="admin-storage-note"><KeyRound size={13} /> Las keys se guardan en PostgreSQL. El cliente las recibe en el chat del pedido y las reclama en «Mis productos».</p>
    </div>
  );
}
