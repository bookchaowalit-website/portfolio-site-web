import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ProjectsClient } from "@/components/projects-client";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-json-ld";
import { BreadcrumbNav } from "@/components/breadcrumb-nav";
import {
  getCanonicalProjectDomain,
  projectDomainMeta,
  projectDomainOrder,
  type ProjectDomain,
} from "@/data/project-domains";
import { problemLaneOrder, type ProblemLane } from "@/data/app-projects";
import { parseProjectShow } from "@/lib/project-catalog";

type Props = {
  params: Promise<{ locale: string; domain: string }>;
  searchParams: Promise<{ page?: string | string[]; q?: string | string[]; focus?: string | string[]; show?: string | string[] }>;
};

function firstQueryValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parsePage(value: string | string[] | undefined): number {
  const page = Number.parseInt(firstQueryValue(value) ?? "1", 10);
  return Number.isFinite(page) && page > 0 ? page : 1;
}

function parseLane(value: string | string[] | undefined): ProblemLane | undefined {
  const candidate = firstQueryValue(value);
  return candidate && problemLaneOrder.includes(candidate as ProblemLane)
    ? candidate as ProblemLane
    : undefined;
}

export function generateStaticParams() {
  return projectDomainOrder.map((domain) => ({ domain }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, domain: rawDomain } = await params;
  const domain = getCanonicalProjectDomain(rawDomain);
  if (!domain) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "projects" });
  const label = t(projectDomainMeta[domain].labelKey);

  return {
    title: `${label} Projects | Chaowalit Greepoke`,
    description: t(projectDomainMeta[domain].descriptionKey),
    alternates: {
      canonical: `/${locale}/projects/domains/${domain}`,
      languages: {
        en: `/en/projects/domains/${domain}`,
        th: `/th/projects/domains/${domain}`,
        "x-default": `/en/projects/domains/${domain}`,
      },
    },
    robots: "index, follow",
  };
}

export default async function ProjectDomainPage({ params, searchParams }: Props) {
  const { locale, domain: rawDomain } = await params;
  setRequestLocale(locale);
  const query = await searchParams;
  const domain = getCanonicalProjectDomain(rawDomain);
  if (!domain) {
    notFound();
  }

  if (rawDomain !== domain) {
    redirect(`/${locale}/projects/domains/${domain}`);
  }

  const canonicalDomain = domain as ProjectDomain;
  const t = await getTranslations({ locale, namespace: "projects" });
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://bookchaowalit.com";
  const label = t(projectDomainMeta[canonicalDomain].labelKey);
  const breadcrumbItems = [
    { name: t("breadcrumbProjects"), href: "/projects" },
    { name: t("domainDirectoryTitle"), href: "/projects/domains" },
    { name: label },
  ];

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      <BreadcrumbNav items={breadcrumbItems} />
      <BreadcrumbJsonLd
        items={[
          { name: t("breadcrumbProjects"), url: `${baseUrl}/${locale}/projects` },
          { name: t("domainDirectoryTitle"), url: `${baseUrl}/${locale}/projects/domains` },
          { name: label, url: `${baseUrl}/${locale}/projects/domains/${canonicalDomain}` },
        ]}
      />
      <ProjectsClient
        initialDomain={canonicalDomain}
        initialLane={parseLane(query.focus)}
        initialShow={parseProjectShow(firstQueryValue(query.show))}
        initialPage={parsePage(query.page)}
        initialSearch={firstQueryValue(query.q)}
      />
    </div>
  );
}
