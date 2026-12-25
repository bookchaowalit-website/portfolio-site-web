import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { ArrowRight, ExternalLink } from "lucide-react";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-json-ld";
import { BreadcrumbNav } from "@/components/breadcrumb-nav";
import { getTechnology } from "@/data/technology";
import portfolio from "@/data/technology-portfolio.json";
import { Link } from "@/i18n/routing";

type Props = { params: Promise<{ locale: string }> };

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://bookchaowalit.com";
const linkClass =
  "inline-flex min-h-11 items-center gap-1.5 font-medium underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** A name with its Thai words marked as Thai, so that the English page is read out right. */
function Name({ text }: { text: string }) {
  return text.split(/([\u0E00-\u0E7F]+)/).map((part, i) =>
    i % 2 ? (
      <span key={i} lang="th">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const { title: name, description } = getTechnology(locale, portfolio);
  const title = `${name} | ${locale === "th" ? "เชาวลิต กรีโภค" : "Chaowalit Greepoke"}`;
  const images = [`/${locale}/opengraph-image`];

  return {
    metadataBase: new URL(baseUrl),
    title,
    description,
    alternates: {
      canonical: `/${locale}/technology`,
      languages: { en: "/en/technology", th: "/th/technology", "x-default": "/en/technology" },
    },
    openGraph: { type: "website", locale, url: `/${locale}/technology`, title, description, images },
    twitter: { card: "summary_large_image", title, description, creator: "@bookchaowalit", images },
  };
}

export default async function TechnologyPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const c = getTechnology(locale, portfolio);
  const facts = [
    { value: `${c.totals.fields[0]} ${c.of} ${c.totals.fields[1]}`, label: c.fields },
    { value: `${c.totals.areas[0]} ${c.of} ${c.totals.areas[1]}`, label: c.areas },
    { value: `${c.totals.demos}`, label: c.demos },
  ];

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8">
      <BreadcrumbJsonLd items={[{ name: "Home", url: baseUrl }, { name: c.title, url: `${baseUrl}/${locale}/technology` }]} />
      <BreadcrumbNav items={[{ name: c.title }]} />

      <header className="py-8">
        <h1 className="text-3xl font-bold">{c.title}</h1>
        <p className="mt-3 max-w-2xl text-base text-muted-foreground">{c.intro}</p>
        <dl className="mt-8 grid gap-6 border-y border-border py-6 sm:grid-cols-3">
          {facts.map((fact) => (
            <div key={fact.label} className="flex flex-col-reverse">
              <dt className="text-sm text-muted-foreground">{fact.label}</dt>
              <dd className="text-2xl font-semibold">{fact.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-muted-foreground">
          {c.checked} {c.checkedOn}
        </p>
      </header>

      <section aria-labelledby="fields-title" className="pb-12">
        <h2 id="fields-title" className="text-2xl font-semibold">
          {c.fieldsTitle}
        </h2>
        <div className="mt-4 divide-y divide-border border-y border-border">
          {c.shown.map((field) => (
            <details key={field.id} className="group">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                <ArrowRight className="size-4 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none" aria-hidden="true" />
                <span className="flex flex-1 flex-col gap-x-4 sm:flex-row sm:items-baseline sm:justify-between">
                  <span>
                    <span className="block font-semibold leading-relaxed">{field.name}</span>
                    {field.otherName && <span className="block text-sm text-muted-foreground">{field.otherName}</span>}
                  </span>
                  <span className="shrink-0 text-sm text-muted-foreground">
                    {field.proven} {c.of} {field.total} {c.areasShort}
                  </span>
                </span>
              </summary>
              <dl className="grid gap-x-6 gap-y-4 pb-5 pl-7 sm:grid-cols-[14rem_1fr]">
                {field.areas.map((area) => (
                  <div key={area.name} className="sm:contents">
                    <dt className="text-sm font-medium">{area.name}</dt>
                    <dd className="flex flex-wrap gap-x-5 text-sm">
                      {area.works.map((work) => (
                        <a
                          key={work.id}
                          href={`#${work.id}`}
                          className="py-1 underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Name text={work.name} />
                        </a>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            </details>
          ))}
        </div>
        {c.missing.length > 0 && (
          <p className="mt-4 text-sm text-muted-foreground">
            {c.notYet}: {c.missing.join(" · ")}
          </p>
        )}
      </section>

      <section aria-labelledby="works-title">
        <h2 id="works-title" className="text-2xl font-semibold">
          {c.worksTitle}
        </h2>
        {c.groups.map((group) => (
          <section key={group.level} aria-labelledby={`level-${group.level}`} className="pt-8">
            <h3 id={`level-${group.level}`} className="text-lg font-semibold">
              {group.name}{" "}
              <span className="font-normal text-muted-foreground">
                {group.works.length} {group.works.length === 1 ? c.piece : c.pieces}
              </span>
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">{group.meaning}</p>
            <ul className="mt-4 grid gap-px border border-border bg-border md:grid-cols-2 md:[&>li:last-child:nth-child(odd)]:col-span-2">
              {group.works.map((work) => (
                <li key={work.id} id={work.id} className="flex scroll-mt-24 flex-col bg-background p-5 target:bg-secondary">
                  <h4 className="font-semibold leading-relaxed">
                    <Name text={work.name} />
                  </h4>
                  <p className="mt-1 text-sm">{work.solution}</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {c.limit}: {work.limit}
                  </p>
                  {work.stack.length > 0 && <p className="mt-1 text-sm text-muted-foreground">{work.stack.join(", ")}</p>}
                  <div className="mt-auto flex flex-wrap items-center gap-x-5 pt-2 text-sm">
                    {work.demo && (
                      <a href={work.demo} target="_blank" rel="noopener noreferrer" className={linkClass} aria-label={`${c.demo}: ${work.name}`}>
                        {c.demo}
                        <ExternalLink className="size-4" aria-hidden="true" />
                      </a>
                    )}
                    {work.caseStudy && (
                      <Link
                        href={{ pathname: "/projects/[slug]", params: { slug: work.caseStudy } }}
                        className={linkClass}
                        aria-label={`${c.caseStudy}: ${work.name}`}
                      >
                        {c.caseStudy}
                      </Link>
                    )}
                    {work.source && (
                      <a href={work.source} target="_blank" rel="noopener noreferrer" className={linkClass} aria-label={`${c.source}: ${work.name}`}>
                        {c.source}
                        <ExternalLink className="size-4" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>

      <p className="mt-10 max-w-2xl text-sm text-muted-foreground">{c.ai}</p>
    </div>
  );
}
