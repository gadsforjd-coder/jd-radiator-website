"use client";

import { useEffect, useState } from "react";
import SalesWaLink from "../SalesWaLink";

// Mobile-only bottom bar for /ru/opt: «Прайс | WhatsApp».
// Telegram is intentionally absent: no verified sales Telegram account exists
// in the codebase yet (only the brand channel). Add a third button here once
// sales has a confirmed t.me link.
// Hidden while the first-screen form (#opt-form) is on screen, so it never
// covers the submit button; appears as soon as the form scrolls away.
export default function OptStickyBar({ priceLabel }: { priceLabel: string }) {
  const [formVisible, setFormVisible] = useState(true);

  useEffect(() => {
    const el = document.getElementById("opt-form");
    if (!el || typeof IntersectionObserver === "undefined") {
      setFormVisible(false);
      return;
    }
    const io = new IntersectionObserver(([e]) => setFormVisible(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      data-opt-bar
      className={`md:hidden fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 gap-2 px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] bg-white/95 backdrop-blur border-t border-[#F1E7DC] shadow-[0_-4px_16px_rgba(30,41,59,0.08)] transition-transform duration-300 ${formVisible ? "translate-y-full" : "translate-y-0"}`}
      aria-hidden={formVisible}
    >
      <a
        href="#opt-form"
        tabIndex={formVisible ? -1 : 0}
        data-umami-event="contact_click"
        data-umami-event-src="ru_opt_sticky"
        className="inline-flex items-center justify-center gap-2 min-h-12 rounded bg-[var(--jd-red)] text-white jd-action"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0" aria-hidden="true">
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
          <path d="M14 3v5h5M9 13h6M9 17h6" />
        </svg>
        {priceLabel}
      </a>
      <SalesWaLink
        src="ru_opt_sticky"
        label="WhatsApp"
        className="inline-flex items-center justify-center gap-2 min-h-12 rounded bg-[#25D366] text-white jd-action"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 shrink-0" aria-hidden="true">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
      </SalesWaLink>
    </div>
  );
}
