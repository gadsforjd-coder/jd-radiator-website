"use client";

import { useAssignedSales } from "../useAssignedSales";
import { salesDisplayName, officeTelLabel } from "../sales";

// Contact card for the no-JS fallback page. Unlike SalesContacts it does NOT
// wait for `mounted`: a visitor without JavaScript must still see a working
// email + WhatsApp link, so the server HTML renders the default salesperson
// and hydrated visitors switch to their assigned one.
export default function HelpContacts({
  emailLabel,
  whatsappLabel,
  phoneLabel,
  locale,
}: {
  emailLabel: string;
  whatsappLabel: string;
  phoneLabel: string;
  locale: string;
}) {
  const { sales: p } = useAssignedSales();
  return (
    <div className="space-y-3 text-[15px]">
      <p className="font-bold text-white">{salesDisplayName(p.name, locale)}</p>
      {p.emails.map((em) => (
        <p key={em}>
          <strong className="text-white">{emailLabel}:</strong>{" "}
          <a
            href={`mailto:${em}`}
            data-umami-event="email_click"
            data-umami-event-src="inquiry_help"
            className="font-semibold underline underline-offset-2 break-all"
          >
            {em}
          </a>
        </p>
      ))}
      <p>
        <strong className="text-white">{phoneLabel}:</strong>{" "}
        <a href="tel:+862269189950" className="font-semibold">
          {officeTelLabel(locale)}
        </a>
      </p>
      <a
        href={`https://wa.me/${p.wa}`}
        target="_blank"
        rel="noopener"
        data-umami-event="wa_click"
        data-umami-event-src="inquiry_help"
        className="inline-flex items-center justify-center gap-2 bg-white text-[#128C7E] font-bold rounded-lg px-5 py-2.5 hover:opacity-90 transition-opacity"
      >
        {whatsappLabel}
      </a>
    </div>
  );
}
