import type { InquiryFrom } from "@/lib/inquiry-from";

// Shown under an inquiry form's submit button ONLY before hydration. The
// button stays disabled until React mounts (so a pre-JS tap can't fall
// through to a native submit), which means a visitor whose JS never runs
// would otherwise face a dead button. This line is in the server HTML and
// disappears once the form is interactive.
export default function NoJsInquiryHelp({
  mounted,
  locale,
  from,
  label,
}: {
  mounted: boolean;
  locale: string;
  from: InquiryFrom;
  label: string;
}) {
  if (mounted) return null;
  return (
    <p className="text-sm text-gray-500 mt-3 text-center" data-nojs-help>
      <a href={`/${locale}/inquiry-help?from=${from}`} className="underline underline-offset-2 hover:text-[var(--jd-red)]">
        {label}
      </a>
    </p>
  );
}
