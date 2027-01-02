"use client";

import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";

// The overview page (in Thai) of the 14 service fields. It is not the front page of that domain, which is a brand of
// its own. Some fields are only planned, so the note has to say that they are not 14 agencies taking work.
const AGENCIES_URL = "https://agency.bookchaowalit.com/agencies/";

export function AgencySamples() {
  const t = useTranslations("home.agencySamples");

  return (
    <section
      aria-labelledby="agency-samples-title"
      className="mx-auto max-w-2xl border-2 border-dashed border-border px-4 py-5 text-center font-[family-name:var(--font-doodle)]"
    >
      <h2 id="agency-samples-title" className="text-xl font-bold leading-normal">{t("title")}</h2>
      <p id="agency-samples-note" className="mt-1 text-base leading-relaxed text-muted-foreground">{t("note")}</p>
      <a
        href={AGENCIES_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-describedby="agency-samples-note"
        className="mt-2 inline-flex min-h-[44px] items-center gap-2 text-base font-bold underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {t("link")}
        <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
      </a>
    </section>
  );
}
