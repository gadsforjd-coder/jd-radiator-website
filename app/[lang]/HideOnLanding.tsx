"use client";

import { usePathname } from "next/navigation";

// Paid-ad landing pages that render WITHOUT the site-wide extras (event /
// brand-notice bars and the floating contact widget with WeChat + Chinese map
// buttons). The page itself carries its own form and contact bar instead.
// /ru/opt = RU wholesale landing page for Yandex Direct / Google Ads
// (owner 珊 2026-12-21).
const LANDING_PATHS = new Set(["/ru/opt"]);

export function isLandingPath(pathname: string | null): boolean {
  return !!pathname && LANDING_PATHS.has(pathname.replace(/\/+$/, ""));
}

export default function HideOnLanding({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (isLandingPath(pathname)) return null;
  return <>{children}</>;
}
