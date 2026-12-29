"use client";

import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { MixedTypographyTitle } from "@/components/ui/mixed-typography";

// One site per field of work, each at <id>.bookchaowalit.com, in Thai at / and in English at /en. The story has one
// address for both languages and its own language button. The pictures of the English pages are in field-sites/en. `focus` is the part of the picture that a
// phone keeps: there the picture is cropped to a square.
const SITES = [
  { id: "software", focus: "object-[72%_50%]", tilt: "-rotate-[0.8deg]" },
  { id: "3d", focus: "object-[37%_50%]", tilt: "rotate-[0.5deg]" },
  { id: "games", focus: "object-[60%_50%]", tilt: "-rotate-[0.4deg]" },
  { id: "patterns", focus: "object-[100%_50%]", tilt: "rotate-[0.6deg]" },
  { id: "data", focus: "object-[0%_50%]", tilt: "-rotate-[0.5deg]" },
  { id: "stories", focus: "object-[78%_50%]", tilt: "rotate-[0.7deg]" },
] as const;

export function FieldSites() {
  const t = useTranslations("home.fieldSites");
  const english = useLocale() === "en";

  return (
    <section className="space-y-8">
      <div className="text-center">
        <MixedTypographyTitle
          as="h2"
          words={[
            { text: t("titleWord1"), style: "cursive", size: "lg" },
            { text: t("titleWord2"), style: "filled", size: "lg" },
          ]}
          className="mb-2"
        />
      </div>

      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
        {SITES.map(({ id, focus, tilt }) => (
          <li key={id} className={tilt}>
            <a
              href={`https://${id}.bookchaowalit.com${english && id !== "stories" ? "/en" : ""}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex h-full items-center border-2 border-dashed border-[oklch(0.80_0_0)] bg-[oklch(0.95_0_0)] font-[family-name:var(--font-doodle)] text-[#161616] [clip-path:polygon(0_0,95%_0,100%_8%,100%_100%,5%_100%,0_92%)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring dark:border-[oklch(0.42_0_0)] dark:bg-[oklch(0.28_0_0)] dark:text-[#ededed] md:flex-col md:items-stretch"
            >
              <Image
                src={`/images/field-sites/${english && id !== "stories" ? "en/" : ""}${id}.webp`}
                alt=""
                width={800}
                height={420}
                unoptimized
                className={`aspect-square w-[42%] shrink-0 object-cover ${focus} md:aspect-[40/21] md:w-full`}
              />
              <div className="min-w-0 flex-1 px-4 py-3 md:pb-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold leading-normal group-hover:underline">{t(`${id}.title`)}</h3>
                  <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
                </div>
                <p className="mt-0.5 text-sm leading-relaxed text-[#595959] dark:text-[#b4b4b4]">{t(`${id}.text`)}</p>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
