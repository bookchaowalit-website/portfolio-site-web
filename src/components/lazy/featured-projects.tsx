import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { getFeaturedCounts, getHomeFeaturedProjects, publicDemoUrl, publicSourceUrl, type AppProject } from "@/data/app-projects";
import { localizeProject, textLang } from "@/data/project-text-th";
import { ProjectStatusBadge } from "@/components/project-status-badge";
import { SectionHeading, textLink } from "@/components/lazy/section-heading";
import { Link } from "@/i18n/routing";

function Work({ project, lead }: { project: AppProject; lead: boolean }) {
  const t = useTranslations("projects");
  const locale = useLocale();
  const demo = publicDemoUrl(project);
  const source = publicSourceUrl(project);
  const page = { pathname: "/projects/[slug]", params: { slug: project.slug } } as const;

  return (
    <article className={lead ? "grid items-center gap-5 md:col-span-2 lg:grid-cols-[7fr_5fr] lg:gap-10" : "flex flex-col gap-4"}>
      {project.previewImage && (
        <div className="relative aspect-[16/10] overflow-hidden border border-border bg-muted">
          <Image
            src={project.previewImage}
            alt={t("screenshotOf", { name: project.name })}
            fill
            sizes={lead ? "(min-width: 1024px) 660px, 100vw" : "(min-width: 768px) 560px, 100vw"}
            className="object-cover object-top"
            unoptimized
            priority={lead}
          />
        </div>
      )}
      <div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span data-testid="featured-work-type">{t(`focus_${project.problemLane}`)}</span>
          <ProjectStatusBadge project={project} />
        </div>
        <h3 className={`mt-2 font-semibold leading-snug ${lead ? "text-2xl md:text-3xl" : "text-xl md:text-2xl"}`}>
          <Link href={page} className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {project.name}
          </Link>
        </h3>
        <p lang={textLang(project.promise, locale)} className="mt-2 text-base leading-relaxed text-pretty">{project.promise}</p>
        {lead && project.problem && (
          <p lang={textLang(project.problem, locale)} className="mt-2 text-base leading-relaxed text-muted-foreground text-pretty">{project.problem}</p>
        )}
        <p className="mt-2 flex flex-wrap gap-x-6">
          <Link href={page} aria-label={`${t("readCaseStudy")} — ${project.name}`} className={textLink}>
            {t("readCaseStudy")}
          </Link>
          {(demo || source) && (
            <a
              href={demo || source}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${demo ? t("liveDemo") : t("sourceCode")} — ${project.name}`}
              className={textLink}
            >
              {demo ? t("liveDemo") : t("sourceCode")}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          )}
        </p>
      </div>
    </article>
  );
}

export function FeaturedProjects() {
  const t = useTranslations("home");
  const tProjects = useTranslations("projects");
  const locale = useLocale();
  const featured = getHomeFeaturedProjects().map((project) => localizeProject(project, locale));
  const counts = getFeaturedCounts(featured);

  return (
    <section className="space-y-8">
      <SectionHeading
        action={
          <Link href="/projects" className={textLink} data-testid="featured-counts">
            {t("viewAllProjectsCount", { total: counts.total })}
          </Link>
        }
      >
        {t("featuredProjectsTitle")}
      </SectionHeading>
      {featured.length === 0 && <p className="text-base text-muted-foreground">{tProjects("featuredEmpty")}</p>}
      <div className="grid gap-x-8 gap-y-12 md:grid-cols-2">
        {featured.map((project, index) => (
          <Work key={project.slug} project={project} lead={index === 0} />
        ))}
      </div>
    </section>
  );
}
