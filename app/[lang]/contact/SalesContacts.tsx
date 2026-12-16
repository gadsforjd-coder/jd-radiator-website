"use client";

import { WeChatRow, type ContactWidgetStrings } from "../ContactWidget";
import { salesDisplayName } from "../sales";
import { useAssignedSales } from "../useAssignedSales";
import { CopyButton, CopyEmailButton, useMailtoBuilder, useWaHref } from "../ContactContext";

// Contact-page right-block sales card. REUSES the floating ContactWidget's SALES
// data + WeChatRow copy component (single source of truth — no second list to
// drift). Per-visitor rotation: shows ONLY the one salesperson assigned to this
// visitor (same person the widget/footer show), via useAssignedSales — no list
// of all 3, no fold-out to the others. Card: emails, phone, WhatsApp button
// (label only, NO number — same rule the widget uses — but the wa.me link is
// preserved), WeChat-copy.
//
// Styling is tuned for the orange gradient info panel (light text on orange),
// distinct from the widget's white panel, but the data/behaviour are shared.
// Rendering waits for `mounted` so the visitor never sees the SSR-default
// person (Lu Nan) flash to their assigned one.
export default function SalesContacts({ t, locale }: { t: ContactWidgetStrings; locale: string }) {
  const { sales: p, mounted } = useAssignedSales();
  // wa.me link with the locale greeting prefilled (page URL). Hook runs
  // before the early return to keep hook order stable.
  const waHref = useWaHref(p.wa);
  const mailto = useMailtoBuilder();
  if (!mounted) return <div className="space-y-4 min-h-[200px]" />;
  return (
    <div className="space-y-4">
        <div
          key={p.name}
          className="rounded-xl bg-white/12 backdrop-blur-sm border border-white/20 p-4"
        >
          <p className="font-bold text-white text-[15px] mb-2">{salesDisplayName(p.name, locale)}</p>

          {p.emails.map((em) => (
            <div key={em} className="flex items-center gap-2">
            <a
              href={mailto(em)}
              data-umami-event="email_click"
              data-umami-event-who={p.name}
              data-umami-event-src="contact_page"
              className="flex min-w-0 flex-1 items-center gap-2.5 py-1 text-[13px] font-medium text-white/90 hover:text-white transition-colors break-all"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
              </svg>
              {em}
            </a>
            <CopyEmailButton
              email={em}
              who={p.name}
              src="contact_page"
              className="shrink-0 rounded-md border border-white/30 bg-white/15 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-white/25 transition-colors"
            />
            </div>
          ))}

          <div className="flex items-center gap-2">
          <a
            href={`tel:${p.tel}`}
            data-umami-event="tel_click"
            data-umami-event-who={p.name}
            data-umami-event-src="contact_page"
            className="flex min-w-0 flex-1 items-center gap-2.5 py-1 text-[13px] font-medium text-white/90 hover:text-white transition-colors"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            <span>{p.telLabel}</span>
          </a>
          <CopyButton
            text={p.tel}
            event="tel_copy"
            who={p.name}
            src="contact_page"
            className="shrink-0 rounded-md border border-white/30 bg-white/15 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-white/25 transition-colors"
          />
          </div>

          {/* WeChat copy row — reuses the widget's WeChatRow. Rendered on the
              orange panel, so we wrap it to lighten its text via CSS context. */}
          <div className="[&_*]:!text-white/90 [&_button]:!border-white/30 [&_button]:!bg-white/15 [&_button]:!text-white">
            <WeChatRow id={p.wechat} who={p.name} t={t} />
          </div>

          {/* WhatsApp — label only, no number (matches the widget); wa.me link kept. */}
          <a
            href={waHref}
            target="_blank"
            rel="noopener"
            data-umami-event="wa_click"
            data-umami-event-who={p.name}
            data-umami-event-src="contact_page"
            className="mt-2 flex items-center justify-center gap-2 bg-white text-[#128C7E] font-bold text-[13px] rounded-lg px-3 py-2 hover:opacity-90 transition-opacity"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
              <path d="M.057 24l1.687-6.163a11.867 11.867 0 0 1-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 0 1 8.413 3.488 11.824 11.824 0 0 1 3.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 0 1-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 0 0 1.51 5.26l-.999 3.648 3.978-1.207zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.096 3.2 5.077 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
            </svg>
            {t.whatsappLabel}
          </a>
        </div>
    </div>
  );
}
