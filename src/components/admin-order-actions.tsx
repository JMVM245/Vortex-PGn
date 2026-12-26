"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, CheckCircle2, LoaderCircle, XCircle } from "lucide-react";

export function AdminOrderActions({ orderId, status }: { orderId: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"" | "confirm" | "reject" | "cancel">("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const payable = status === "PENDING" || status === "PAYMENT_REVIEW";

  async function run(action: "confirm" | "reject" | "cancel") {
    setBusy(action);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/orders/${orderId}/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: action === "reject" ? JSON.stringify({ note: note.trim() || undefined }) : undefined,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "No se pudo completar la acción.");
      if (action === "confirm") {
        const keys = Array.isArray(result.keys) ? result.keys.map((item: { code: string }) => item.code).join(", ") : "";
        setMessage(`Pago confirmado. Key entregada al cliente: ${keys}`);
      }
      if (action === "reject") {
        setMessage("Comprobante rechazado. El cliente puede enviar uno nuevo.");
        setRejecting(false);
        setNote("");
      }
      if (action === "cancel") setMessage("Pedido cancelado.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo completar la acción.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="admin-order-actions">
      {payable ? (
        <>
          <div className="admin-actions-row">
            <button type="button" className="button-primary admin-action-confirm" disabled={Boolean(busy)} onClick={() => run("confirm")}>
              {busy === "confirm" ? <LoaderCircle size={15} className="spin" /> : <CheckCircle2 size={15} />}
              {busy === "confirm" ? "Confirmando…" : "Confirmar pago y entregar key"}
            </button>
            {status === "PAYMENT_REVIEW" && (
              <button type="button" className="button-outline admin-action-reject" disabled={Boolean(busy)} onClick={() => setRejecting(!rejecting)}>
                <XCircle size={15} /> Rechazar comprobante
              </button>
            )}
            <button
              type="button"
              className="button-quiet admin-action-cancel"
              disabled={Boolean(busy)}
              onClick={() => {
                if (window.confirm("¿Cancelar este pedido? El cliente verá el aviso en el chat.")) void run("cancel");
              }}
            >
              {busy === "cancel" ? <LoaderCircle size={15} className="spin" /> : <Ban size={15} />} Cancelar pedido
            </button>
          </div>
          {rejecting && (
            <div className="admin-reject-box">
              <label htmlFor="reject-note">Motivo del rechazo (opcional)</label>
              <input id="reject-note" value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} placeholder="Ej.: El comprobante está borroso o el valor no coincide." />
              <button type="button" className="button-outline" disabled={busy === "reject"} onClick={() => run("reject")}>
                {busy === "reject" ? "Rechazando…" : "Confirmar rechazo"}
              </button>
            </div>
          )}
          <p className="admin-actions-note">Al confirmar el pago se asigna una key del inventario del producto (o se genera automáticamente) y se envía al cliente en el chat.</p>
        </>
      ) : (
        <p className="admin-actions-note">Este pedido ya no admite confirmación de pago. Las keys entregadas aparecen abajo y en el chat.</p>
      )}
      {error && <p className="checkout-error" role="alert">{error}</p>}
      {message && <p className="admin-success"><CheckCircle2 size={15} /> {message}</p>}
    </div>
  );
}
