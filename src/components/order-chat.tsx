"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ArrowUpRight, Check, Copy, FileText, KeyRound, LoaderCircle, Paperclip, Send, ShieldCheck, Sparkles, TriangleAlert } from "lucide-react";
import { formatDateTime, getOrderStatusMeta, type ChatMessageView, type ChatState } from "@/lib/order-constants";
import type { Locale } from "@/lib/i18n/config";
import { localizeSystemMessage, translator, type Translate } from "@/lib/i18n/dictionaries";

type Props = {
  mode: "customer" | "admin";
  initial: ChatState;
  pollUrl: string;
  messagesUrl: string;
  methodUrl?: string;
  locale?: Locale;
};

const maxFileBytes = 8 * 1024 * 1024;
const allowedMime = ["image/png", "image/jpeg", "image/webp", "image/gif", "application/pdf"];
const allowedExtensions = ["png", "jpg", "jpeg", "webp", "gif", "pdf"];

export function OrderChat({ mode, initial, pollUrl, messagesUrl, methodUrl, locale = "es" }: Props) {
  const t = translator(locale);
  const [state, setState] = useState<ChatState>(initial);
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setState(initial);
  }, [initial]);

  async function refresh() {
    try {
      const response = await fetch(pollUrl, { cache: "no-store" });
      if (!response.ok) return;
      const data = (await response.json()) as ChatState;
      setState(data);
    } catch {
      // La siguiente consulta automática volverá a intentarlo.
    }
  }

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 4000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pollUrl]);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [state.messages.length]);

  const meta = getOrderStatusMeta(locale, state.status);
  const closed = state.status === "CANCELLED" || state.status === "REFUNDED" || state.status === "FAILED";
  const canPay = state.status === "PENDING" || state.status === "PAYMENT_REVIEW";
  const isCustomer = mode === "customer";
  const hasUnclaimedKey = state.keys.some((key) => key.status === "ASSIGNED");

  function pickFile(next: File | null) {
    setError("");
    if (!next) {
      setFile(null);
      return;
    }
    const extension = next.name.split(".").pop()?.toLowerCase() ?? "";
    const typeAllowed = next.type ? allowedMime.includes(next.type) : true;
    if (!typeAllowed || !allowedExtensions.includes(extension)) {
      setError(t("chat.errFormat"));
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    if (next.size > maxFileBytes) {
      setError(t("chat.errSize"));
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    setFile(next);
  }

  async function chooseMethod(methodId: string) {
    if (!methodUrl || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(methodUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ methodId }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? t("chat.errPickMethod"));
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("chat.errPickMethod"));
    } finally {
      setBusy(false);
    }
  }

  async function copyKey(id: string, code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(""), 1800);
    } catch {
      setError(t("chat.errCopy"));
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    if (!isCustomer) {
      if (!text.trim()) return;
      setBusy(true);
      setError("");
      try {
        const response = await fetch(messagesUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ body: text.trim() }),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error ?? t("chat.errSend"));
        setText("");
        await refresh();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : t("chat.errSend"));
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!text.trim() && !file) {
      setError(t("chat.errEmpty"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      if (text.trim()) form.set("body", text.trim());
      if (file) form.set("file", file);
      const response = await fetch(messagesUrl, { method: "POST", body: form });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? t("chat.errSend"));
      setText("");
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("chat.errSend"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="order-chat" aria-label={t("chat.aria")}>
      <div className={`chat-status-banner tone-${meta.tone}`}>
        <span className="chat-status-label">{meta.label}</span>
        <span>{meta.hint}</span>
      </div>

      {isCustomer && canPay && state.methods.length > 0 && (
        <div className="chat-payment-options">
          <div className="chat-panel-title"><span><ShieldCheck size={14} /> {t("chat.chooseMethod")}</span><small>{t("chat.step1")}</small></div>
          <div className="payment-option-grid">
            {state.methods.map((method) => {
              const selected = state.paymentMethodId === method.id;
              return (
                <button
                  key={method.id}
                  type="button"
                  className={selected ? "payment-method-option selected" : "payment-method-option"}
                  onClick={() => chooseMethod(method.id)}
                  disabled={busy}
                >
                  <span className="payment-radio" />
                  <span className="payment-option-copy">
                    <b>{method.name}</b>
                    <small>{selected ? t("chat.selected") : t("chat.seeDetails")}</small>
                  </span>
                  {selected && <Check size={15} />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {isCustomer && canPay && state.methods.length === 0 && (
        <div className="chat-empty-methods"><TriangleAlert size={14} /> {t("chat.noMethods")}</div>
      )}

      {state.keys.length > 0 && (
        <div className="chat-keys">
          <div className="chat-panel-title">
            <span><KeyRound size={14} /> {isCustomer ? t("chat.yourKeys") : t("chat.deliveredKeys")}</span>
            <small>{t("chat.claimedCount", { claimed: state.keys.filter((key) => key.status === "CLAIMED").length, total: state.keys.length })}</small>
          </div>
          {state.keys.map((key) => (
            <div className={key.status === "REVOKED" ? "chat-key revoked" : "chat-key"} key={key.id}>
              <div className="chat-key-copy">
                <small>{key.productName}</small>
                <code>{key.code}</code>
              </div>
              <div className="chat-key-actions">
                <span className={`key-status key-status-${key.status.toLowerCase()}`}>
                  {key.status === "CLAIMED" ? t("chat.keyClaimed") : key.status === "REVOKED" ? t("chat.keyRevoked") : t("chat.keyDelivered")}
                </span>
                {key.status !== "REVOKED" && (
                  <button type="button" className="copy-button" onClick={() => copyKey(key.id, key.code)}>
                    {copiedId === key.id ? <Check size={13} /> : <Copy size={13} />} {copiedId === key.id ? t("common.copied") : t("common.copy")}
                  </button>
                )}
              </div>
            </div>
          ))}
          {isCustomer && hasUnclaimedKey && (
            <Link href="/mis-productos" className="text-link chat-claim-link">{t("chat.claimInProducts")} <ArrowUpRight size={14} /></Link>
          )}
        </div>
      )}

      <div className="chat-messages" ref={listRef}>
        {state.messages.map((message) => (
          <MessageBubble key={message.id} message={message} mode={mode} t={t} locale={locale} />
        ))}
      </div>

      {error && <p className="checkout-error chat-error" role="alert">{error}</p>}

      {closed ? (
        <p className="chat-closed-note">{t("chat.closed")}</p>
      ) : (
        <form className="chat-composer" onSubmit={submit}>
          <div className="chat-composer-row">
            <input
              className="chat-text-input"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={isCustomer ? (canPay ? t("chat.placeholder.pay") : t("chat.placeholder.support")) : t("chat.placeholder.admin")}
              maxLength={2000}
              aria-label={t("chat.messageAria")}
            />
            {isCustomer && canPay && (
              <>
                <input
                  ref={fileRef}
                  id="chat-proof-file"
                  type="file"
                  className="chat-file-input"
                  accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"
                  onChange={(event) => pickFile(event.target.files?.[0] ?? null)}
                />
                <label htmlFor="chat-proof-file" className="chat-attach-button" title={t("chat.attach")}>
                  <Paperclip size={15} /> <span>{file ? t("chat.change") : t("chat.proof")}</span>
                </label>
              </>
            )}
            <button className="button-primary chat-send-button" type="submit" disabled={busy || (!text.trim() && !file)}>
              {busy ? <LoaderCircle size={15} className="spin" /> : <Send size={15} />}
              <span>{busy ? t("chat.sending") : isCustomer && file ? t("chat.sendProof") : t("chat.send")}</span>
            </button>
          </div>
          {file && (
            <p className="chat-file-name">
              <FileText size={13} /> {file.name}
              <button type="button" onClick={() => { setFile(null); if (fileRef.current) fileRef.current.value = ""; }}>{t("chat.remove")}</button>
            </p>
          )}
          {isCustomer && canPay && !file && (
            <p className="chat-composer-note">{t("chat.notePay")}</p>
          )}
          {isCustomer && state.status === "PAID" && (
            <p className="chat-composer-note">{t("chat.notePaid")}</p>
          )}
          {!isCustomer && <p className="chat-composer-note">{t("chat.noteAdmin")}</p>}
        </form>
      )}
    </section>
  );
}

function MessageBubble({ message, mode, t, locale }: { message: ChatMessageView; mode: "customer" | "admin"; t: Translate; locale: Locale }) {
  const body = localizeSystemMessage(locale, message.body);
  if (message.sender === "SYSTEM") {
    return (
      <div className="chat-msg system">
        <div className="chat-system-icon"><Sparkles size={13} /></div>
        <div className="chat-bubble">
          <p>{body}</p>
          <time>{formatDateTime(message.createdAt, locale)}</time>
        </div>
      </div>
    );
  }
  const own = (mode === "customer" && message.sender === "CUSTOMER") || (mode === "admin" && message.sender === "ADMIN");
  const author = message.sender === "CUSTOMER" ? (mode === "admin" ? t("chat.authorClient") : t("chat.authorYou")) : t("chat.authorSupport");
  return (
    <div className={own ? `chat-msg ${message.sender.toLowerCase()} own` : `chat-msg ${message.sender.toLowerCase()}`}>
      <div className="chat-bubble">
        <span className="chat-author">{author}</span>
        {body && <p>{body}</p>}
        {message.attachment && (message.attachment.isImage ? (
          <a href={message.attachment.url} target="_blank" rel="noreferrer" className="chat-attachment">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={message.attachment.url} alt={message.attachment.name} className="chat-image" loading="lazy" />
            <span><FileText size={12} /> {message.attachment.name}</span>
          </a>
        ) : (
          <a href={message.attachment.url} target="_blank" rel="noreferrer" className="chat-attachment chat-attachment-file">
            <FileText size={15} /> <span>{message.attachment.name}</span>
          </a>
        ))}
        <time>{formatDateTime(message.createdAt, locale)}</time>
      </div>
    </div>
  );
}
