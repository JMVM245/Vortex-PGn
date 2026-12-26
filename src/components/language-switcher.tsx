"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Globe } from "lucide-react";
import { localeCookieName, localeMeta, locales, type Locale } from "@/lib/i18n/config";
import { translate } from "@/lib/i18n/dictionaries";

export function LanguageSwitcher({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<Locale>(locale);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCurrent(locale);
  }, [locale]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function select(next: Locale) {
    setOpen(false);
    setCurrent(next);
    if (next === locale) return;
    const secure = window.location.protocol === "https:" ? "; secure" : "";
    document.cookie = `${localeCookieName}=${next}; path=/; max-age=31536000; samesite=lax${secure}`;
    router.refresh();
  }

  const label = translate(current, "nav.language");

  return (
    <div className="lang-menu" ref={ref}>
      <button
        type="button"
        className="lang-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        title={label}
        onClick={() => setOpen((value) => !value)}
      >
        <Globe size={15} aria-hidden="true" />
        <span>{localeMeta[current].short}</span>
        <ChevronDown size={12} className="lang-chevron" aria-hidden="true" />
      </button>
      {open && (
        <div className="lang-dropdown" role="listbox" aria-label={label}>
          {locales.map((code) => (
            <button
              key={code}
              type="button"
              role="option"
              aria-selected={code === current}
              className={code === current ? "lang-option active" : "lang-option"}
              onClick={() => select(code)}
            >
              <span>{localeMeta[code].name}</span>
              <small>{localeMeta[code].short}</small>
              {code === current && <Check size={13} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
