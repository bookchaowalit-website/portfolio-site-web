import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { ArrowRight, ExternalLink } from "lucide-react";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-json-ld";
import { BreadcrumbNav } from "@/components/breadcrumb-nav";
import { JsonLd } from "@/components/json-ld";
import { getServices } from "@/data/services";
import { Link } from "@/i18n/routing";

type Props = { params: Promise<{ locale: string }> };

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://bookchaowalit.com";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const { title: name, description } = getServices(locale);
  const title = `${name} | ${locale === "th" ? "เชาวลิต กรีโภค" : "Chaowalit Greepoke"}`;
  const images = [`/${locale}/opengraph-image`];

  return {
    metadataBase: new URL(baseUrl),
    title,
    description,
    alternates: {
      canonical: `/${locale}/services`,
      languages: { en: "/en/services", th: "/th/services", "x-default": "/en/services" },
    },
    openGraph: { type: "website", locale, url: `/${locale}/services`, title, description, images },
    twitter: { card: "summary_large_image", title, description, creator: "@bookchaowalit", images },
  };
}

export default async function ServicesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const c = getServices(locale);
  const url = `${baseUrl}/${locale}/services`;

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8">
      <BreadcrumbJsonLd items={[{ name: "Home", url: baseUrl }, { name: c.title, url }]} />
      <BreadcrumbNav items={[{ name: c.title }]} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: c.title,
          url,
          itemListElement: c.services.map((s, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: {
              "@type": "Service",
              name: s.name,
              description: s.summary,
              url: `${url}#${s.id}`,
              provider: { "@type": "Person", name: "Chaowalit Greepoke", url: baseUrl },
            },
          })),
        }}
      />

      <header className="py-8">
        <h1 className="text-3xl font-bold">{c.title}</h1>
        <p className="mt-3 max-w-2xl text-base text-muted-foreground">{c.intro}</p>
      </header>

      <div className="grid gap-px border border-border bg-border md:grid-cols-2">
        {c.services.map((s) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="flex flex-col bg-background p-6">
            <h2 id={`${s.id}-title`} className="text-lg font-semibold">
              {s.name}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{s.summary}</p>
            <p className="mt-4 text-2xl font-semibold">{s.price}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {c.timeLabel}: {s.time}
            </p>
            <h3 className="mt-5 text-sm font-semibold">{c.includesLabel}</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {s.includes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="mt-auto pt-5 text-sm text-muted-foreground">
              <span className="font-semibold">{c.excludesLabel}:</span> {s.excludes}
            </p>
          </section>
        ))}
      </div>

      <section aria-labelledby="steps-title" className="py-12">
        <h2 id="steps-title" className="text-2xl font-semibold">
          {c.stepsTitle}
        </h2>
        <ol className="mt-5 grid gap-6 md:grid-cols-3">
          {c.steps.map((step, i) => (
            <li key={step.title} className="border-t border-foreground pt-3">
              <h3 className="text-base font-semibold">
                {i + 1}. {step.title}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="proof-title" className="pb-12">
        <h2 id="proof-title" className="text-2xl font-semibold">
          {c.proofTitle}
        </h2>
        <ul className="mt-4 divide-y divide-border border-y border-border">
          {c.proof.map((p) => (
            <li key={p.href} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
              <span className="text-sm">{p.text}</span>
              <a
                href={p.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 shrink-0 items-center gap-2 text-sm font-medium underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {p.linkLabel}
                <ExternalLink className="size-4" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="contact-title" className="border border-border bg-secondary p-6">
        <h2 id="contact-title" className="text-lg font-semibold">
          {c.contactTitle}
        </h2>
        <p className="mt-1 text-sm">{c.contactText}</p>
        <Link
          href="/contact"
          className="mt-4 inline-flex min-h-11 items-center gap-2 bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          {c.contactLabel}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
