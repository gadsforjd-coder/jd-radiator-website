import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { columnHeadersCopy, headerShapes, headerSpecs, headerImages } from "@/lib/columnHeadersCopy";

/** "Headers supplied separately" block, rendered under the steel column grid. */
export default function ColumnHeaders({ locale }: { locale: Locale }) {
  const c = columnHeadersCopy[locale] ?? columnHeadersCopy.en;
  return (
    <section id="column-headers" className="mt-10 scroll-mt-28 rounded-xl border border-[#F1E7DC] bg-[#FFF7ED] p-5 lg:p-8">
      <h3 className="jd-card text-[#1E293B] mb-2">{c.title}</h3>
      <p className="text-gray-600 max-w-4xl jd-body">{c.lead}</p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 max-w-4xl">
        {headerShapes.map((shape) => (
          <div key={shape} className="rounded-lg overflow-hidden bg-white border border-[#F1E7DC]">
            <div className="relative aspect-[4/3] bg-gray-50">
              <Image src={headerImages[shape]} alt={c.shapes[shape]} fill className="object-cover" sizes="(max-width: 639px) calc(100vw - 88px), (max-width: 767px) calc(33vw - 40px), 280px" />
            </div>
            <div className="p-4">
              <p className="jd-card text-[#1E293B] mb-2">{c.shapes[shape]}</p>
              <ul className="space-y-1">
                {headerSpecs[shape].map((s) => (
                  <li key={s.tube} className="text-[#64748B] jd-small">{c.line(s.tube, s.depth)}</li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <p className="text-gray-600 jd-small">{c.note}</p>
        <Link
          href="#quick-inquiry"
          data-umami-event="contact_click"
          data-umami-event-src="column_headers"
          className="inline-flex items-center min-h-11 px-5 bg-[var(--jd-red)] text-white jd-action rounded hover:bg-orange-700 transition-colors"
        >
          {c.cta}
        </Link>
      </div>
    </section>
  );
}
