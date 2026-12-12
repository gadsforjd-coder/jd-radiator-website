"use client";

import { useAssignedSales } from "./useAssignedSales";
import { useWaHref } from "./ContactContext";

// Reusable WhatsApp link that points at the visitor's ASSIGNED salesperson
// (per-visitor rotation). A tiny client island so it can be dropped into
// server-rendered pages (e.g. the products hero) without turning the whole page
// client. SSR default = index 0 (Lu Nan), identical to the old hardcoded link,
// so cached HTML and crawler-visible markup are unchanged.
//
// `src` is the umami attribution source; `label` + `children` (icon) and
// `className` are passed through so each placement keeps its own styling.
export default function SalesWaLink({
  src,
  className,
  label,
  children,
}: {
  src: string;
  className: string;
  label: string;
  children?: React.ReactNode;
}) {
  const { sales } = useAssignedSales();
  // wa.me link with the locale greeting prefilled (product + page URL).
  const waHref = useWaHref(sales.wa);
  return (
    <a
      href={waHref}
      target="_blank"
      rel="noopener"
      data-umami-event="wa_click"
      data-umami-event-who={sales.name}
      data-umami-event-src={src}
      className={className}
    >
      {children}
      {label}
    </a>
  );
}
