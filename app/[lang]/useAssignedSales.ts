"use client";

import { useEffect, useState } from "react";
import { SALES } from "./ContactWidget";

// Per-visitor single-salesperson rotation (client side).
//
// The assignment itself is decided in middleware.ts and pinned in the
// client-readable `jd_sales` cookie (0|1|2, 1-year, SameSite=Lax). This hook is
// the SINGLE place that reads it, so every sales-display surface (floating
// widget, contact page, quick-inquiry, footer) shows the SAME person for a
// given visitor on every page/lang — they can never drift.
//
// SSR / pre-hydration / crawler default = index 0 (Lu Nan): the server-rendered
// HTML is identical for everyone, so it stays cacheable with no per-IP cache
// fragmentation and no SEO jitter. Real visitors swap to their assigned person
// right after mount. `mounted` lets a surface hide its contact rows until the
// real index is known, avoiding a flash from Lu Nan to the assigned person.

const SALES_COOKIE = "jd_sales";

function readSalesIndex(): number {
  if (typeof document === "undefined") return 0;
  // document.cookie can throw (e.g. sandboxed / cookie-blocked contexts) —
  // fall back to the default salesperson instead of crashing (F6-P1-07).
  try {
    const m = document.cookie.match(/(?:^|;\s*)jd_sales=([0-2])(?:;|$)/);
    return m ? Number(m[1]) : 0;
  } catch {
    return 0;
  }
}

export type AssignedSales = {
  // Assigned SALES index (0..2). 0 before mount / when no cookie.
  index: number;
  // The assigned SALES entry (SALES[index]).
  sales: (typeof SALES)[number];
  // False until the client effect has run — use it to defer rendering the
  // rotating contact rows and avoid a visible swap after hydration.
  mounted: boolean;
};

export function useAssignedSales(): AssignedSales {
  // Default 0 on the server and first client render so hydration matches the
  // cached HTML; the effect below corrects it to the cookie's value.
  const [index, setIndex] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setIndex(readSalesIndex());
    setMounted(true);
  }, []);

  return { index, sales: SALES[index], mounted };
}

export { SALES_COOKIE };
