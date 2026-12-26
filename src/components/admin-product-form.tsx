"use client";

import { useState, useEffect } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { Check, LoaderCircle, Plus, Trash, Edit } from "lucide-react";

const blank = { name: "", slug: "", category: "", summary: "", description: "", framework: "", priceUsd: "", imageUrl: "/images/inventory-art.svg" };

export function AdminProductForm({ productId, onCancel, onSuccess }: { productId?: string; onCancel?: () => void; onSuccess?: (product: any) => void } = {}) {
  const router = useRouter();
  const [form, setForm] = useState<typeof blank>(blank);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [product, setProduct] = useState(null);

  // Cargar producto existente si viene ID
  useEffect(() => {
    if (productId) {
      fetch(`/api/admin/products/${productId}`)
        .then((r) => r.json())
        .then((data) => {
          setProduct(data.product);
          const p = data.product;
          setForm({
            name: p.name || "",
            slug: p.slug || "",
            category: p.category?.name || "",
            summary: p.summary || "",
            description: p.description || "",
            framework: p.framework || "",
            priceUsd: (p.priceUsdCents ?? 0) / 100,
            imageUrl: p.imageUrl || "/images/inventory-art.svg",
          });
          setIsEditing(true);
        })
        .catch((e) => {
          setError("No se pudo cargar el producto.");
          setIsEditing(false);
        });
    } else {
      setIsEditing(false);
    }
  }, [productId]);

  // Si el padre quiere cancelar la edición
  useEffect(() => {
    if (onCancel && !productId) onCancel();
  }, [onCancel, productId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(""); setError("");
    try {
      // Si estamos editando y no hay nuevo ZIP, solo actualizamos datos
      if (isEditing && !file) {
        const response = await fetch(`/api/admin/products/${productId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, priceUsd: Number(form.priceUsd) }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "No se pudo guardar.");
        setMessage(`Producto "${product?.name}" actualizado correctamente.`);
        setForm(blank);
        setIsEditing(false);
        setFile(null);
        onCancel?.();
        router.refresh();
        return;
      }

      // Si hay archivo ZIP, subimos como nuevo versión
      if (!file || file.size > 200 * 1024 * 1024 || !file.name.toLowerCase().endsWith(".zip")) {
        throw new Error("Selecciona un ZIP válido de hasta 200 MB.");
      }
      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, priceUsd: Number(form.priceUsd) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo guardar.");
      await upload(`products/${result.product.id}/v1-${crypto.randomUUID()}.zip`, file, { access: "private", handleUploadUrl: "/api/admin/uploads", clientPayload: JSON.stringify({ productId: result.product.id }) });
      setMessage(`ZIP recibido para ${result.product.name}. El producto queda pendiente de revisión.`);
      setForm(blank);
      setIsEditing(false);
      setFile(null);
      onCancel?.();
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar el producto.");
    } finally { setBusy(false); }
  }

  return (
    <form className="admin-product-form" onSubmit={submit}>
      <div className="admin-form-heading">
        <div>
          {isEditing ? (
            <>
              <Edit size={18} className="admin-form-icon" /> <h2>Editar recurso</h2>
              <p>Modifica los datos del producto existente</p>
            </>
          ) : (
            <>
              <Plus size={18} className="admin-form-icon" /> <h2>Agregar script al catálogo</h2>
              <p>Crea un nuevo recurso para la tienda</p>
            </>
          )}
          <span className="draft-badge">{isEditing ? "MODIFICACIÓN · REVISIÓN REQUERIDA" : "ZIP PRIVADO · REVISIÓN REQUERIDA"}</span>
        </div>
        {isEditing && (
          <button className="button-secondary admin-delete-button" onClick={() => {
            if (window.confirm("¿Seguro que quieres eliminar este producto? Esta acción no se puede deshacer.")) {
              fetch(`/api/admin/products/${productId}`, { method: "DELETE" })
                .then((r) => r.json())
                .then((d) => {
                  if (d.ok) {
                    setMessage("Producto eliminado.");
                    setForm(blank);
                    setIsEditing(false);
                    setFile(null);
                    onCancel?.();
                    router.refresh();
                  } else {
                    setError(d.error ?? "No se pudo eliminar.");
                  }
                })
                .catch(() => setError("Error al eliminar el producto."));
            }
          }}>
            <Trash size={14} /> Eliminar producto
          </button>
        )}
      </div>

      <div className="admin-form-grid">
        <label>Nombre
          <input
            required
            minLength={3}
            maxLength={180}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Vortex Inventory"
          />
        </label>

        <label>Slug de la URL
          <input
            required
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
            placeholder="vortex-inventory"
          />
        </label>

        <label>Categoría
          <input
            required
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            placeholder="Sistemas"
          />
        </label>

        <label>Framework
          <input
            required
            value={form.framework}
            onChange={(e) => setForm({ ...form, framework: e.target.value })}
            placeholder="QBCore · Qbox"
          />
        </label>

        <label>Precio USD
          <input
            required
            type="number"
            min="0.50"
            max="10000"
            step="0.01"
            value={form.priceUsd}
            onChange={(e) => setForm({ ...form, priceUsd: e.target.value })}
            placeholder="24.99"
          />
        </label>

        <label>Ilustración
          <select value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}>
            <option value="/images/inventory-art.svg">Inventory</option>
            <option value="/images/dispatch-art.svg">Dispatch</option>
            <option value="/images/medic-art.svg">Medic</option>
            <option value="/images/garage-art.svg">Garage</option>
          </select>
        </label>

        <label className="admin-form-wide">Resumen
          <input
            required
            minLength={10}
            maxLength={300}
            value={form.summary}
            onChange={(e) => setForm({ ...form, summary: e.target.value })}
            placeholder="Resumen corto para el catálogo"
          />
        </label>

        <label className="admin-form-wide">Descripción
          <textarea
            required
            minLength={20}
            maxLength={10000}
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe el recurso y lo que incluye"
          ></textarea>
        </label>

        <label className="admin-form-wide">Archivo ZIP (máximo 200 MB)
          <input
            required
            type="file"
            accept=".zip,application/zip,application/x-zip-compressed"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          {isEditing && <p className="admin-form-hint">Deja vacío para actualizar solo los datos del producto.</p>}
        </label>
      </div>

      {error && <p role="alert" className="checkout-error">{error}</p>}
      {message && <p className="admin-success"><Check size={15} />{message}</p>}

      <div className="admin-form-foot">
        {isEditing ? (
          <p>Los cambios se guardan al enviar. El ZIP opcional subirá una nueva versión.</p>
        ) : (
          <p>El ZIP se sube a un almacén privado de Vercel Blob. El recurso queda en revisión y no se vende todavía.</p>
        )}

        <button className="button-primary" disabled={busy}>
          {busy ? (
            <><LoaderCircle size={15} className="spin" /> Subiendo…
          ) : isEditing ? (
            <><Edit size={15} /> Guardar cambios
          ) : (
            <><Plus size={15} /> Crear y subir ZIP
          )}</button>
        )}
      </div>
    </form>
  );
}

// Helper to create a new product form (no productId)
export function AdminProductFormNew() {
  return <AdminProductForm />;
}

// Helper to edit an existing product (requires productId)
export function AdminProductFormEdit({ productId, onCancel, onSuccess }: { productId: string; onCancel?: () => void; onSuccess?: (product: any) => void }) {
  return <AdminProductForm productId={productId} onCancel={onCancel} onSuccess={onSuccess} />;
}