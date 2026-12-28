"use client";

import { useState, useMemo, useCallback, useEffect, useRef, type MouseEvent } from "react";
import { usePathname } from "next/navigation";
import NextLink from "next/link";
import { Link } from "@/i18n/routing";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  allProjects,
  getOpenDemoCount,
  getCatalogFeaturedProjects,
  getFeaturedCounts,
  problemLaneOrder,
  publicDemoUrl,
  publicSourceUrl,
  type AppProject,
  type ProblemLane,
  type ProjectDomain,
} from "@/data/app-projects";
import { localizeProject, textLang, projectSearchText } from "@/data/project-text-th";
import { getActiveProjectDomains, getProjectsForDomain, getProjectDomains, projectDomainMeta } from "@/data/project-domains";
import { ProjectStatusBadge } from "@/components/project-status-badge";
import { SectionHeading, textLink } from "@/components/lazy/section-heading";
import { projectDemoState } from "@/lib/project-badge";
import { matchesProjectShow, parseProjectShow, projectShowOrder, sortForCatalog, type ProjectShow } from "@/lib/project-catalog";
import { ArrowUpRight, ChevronDown, Github, Search } from "lucide-react";

/** How many cards one press of "Show more" adds. */
const BATCH_SIZE = 18;

type Filters = { page: number; search: string; lane: ProblemLane | "all"; show: ProjectShow | "all" };

function filterQuery({ page, search, lane, show }: Filters): string {
  const params = new URLSearchParams();
  if (page > 1) params.set("page", String(page));
  if (search.trim()) params.set("q", search.trim());
  if (lane !== "all") params.set("focus", lane);
  if (show !== "all") params.set("show", show);
  const query = params.toString();
  return query ? `?${query}` : "";
}

/** One project: name, one or two plain sentences, a label, and the demo when it opens. The name is the link; it covers the card. */
function ProjectCard({ project: source, picture = false }: { project: AppProject; picture?: boolean }) {
  const t = useTranslations("projects");
  const locale = useLocale();
  const project = localizeProject(source, locale);
  const demoState = projectDemoState(project);
  const demo = publicDemoUrl(project);
  const sourceUrl = publicSourceUrl(project);
  const offline = demoState === "offline";
  const summary = picture ? project.promise ?? project.description : project.description;

  return (
    <li className="group relative flex flex-col border-b border-r border-border p-5 transition-colors hover:bg-secondary">
      {picture && project.previewImage && (
        <div className="relative mb-4 aspect-[16/10] overflow-hidden border border-border bg-muted">
          <Image
            src={project.previewImage}
            alt={t("screenshotOf", { name: project.name })}
            fill
            sizes="(min-width: 1024px) 340px, (min-width: 768px) 50vw, 100vw"
            className="object-cover object-top"
            loading="lazy"
            unoptimized
          />
        </div>
      )}
      <h3 className="text-lg font-semibold leading-snug">
        <Link
          href={{ pathname: "/projects/[slug]", params: { slug: project.slug } }}
          className="inline-block py-0.5 after:absolute after:inset-0 group-hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {project.name}
        </Link>
      </h3>
      <p lang={textLang(summary, locale)} className="mt-1 text-base leading-relaxed text-muted-foreground text-pretty">
        {summary}
      </p>
      <div className="mt-auto flex min-h-11 flex-wrap items-center gap-x-4 pt-2">
        {/* "Live" beside "Offline" would contradict itself, so an offline card keeps only the second label. */}
        {!(offline && project.evidenceLevel === "Live") && <ProjectStatusBadge project={project} />}
        {offline && <span className="text-sm text-muted-foreground">{t("demoOffline")}</span>}
        {demo && (
          <a
            href={demo}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${t("openDemo")} — ${project.name}`}
            className={`relative z-10 ${textLink}`}
          >
            {t("openDemo")}
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        )}
        {sourceUrl && (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${t("sourceCode")} — ${project.name}`}
            className="relative z-10 -mr-3 ml-auto inline-flex size-11 items-center justify-center text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Github className="size-4" aria-hidden="true" />
          </a>
        )}
      </div>
    </li>
  );
}

const cardGrid = "grid grid-cols-1 border-l border-t border-border md:grid-cols-2 lg:grid-cols-3";

function FilterLink({ href, active, count, children }: { href: string; active: boolean; count?: number; children: string }) {
  return (
    <NextLink
      href={href}
      scroll={false}
      aria-current={active ? "page" : undefined}
      className={`inline-flex min-h-11 items-center gap-2 border px-3 text-base transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        active ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-foreground"
      }`}
    >
      {children}
      {count !== undefined && <span className="text-sm tabular-nums">{count}</span>}
    </NextLink>
  );
}

export function ProjectsClient({
  initialDomain,
  initialLane,
  initialShow,
  initialPage = 1,
  initialSearch = "",
}: {
  initialDomain?: ProjectDomain;
  initialLane?: ProblemLane;
  initialShow?: ProjectShow;
  initialPage?: number;
  initialSearch?: string;
} = {}) {
  const t = useTranslations("projects");
  const pathname = usePathname();
  const activeDomain = initialDomain ?? "all";
  const activeShow = initialShow ?? "all";
  const startLane = initialLane ?? "all";
  const startPage = Math.max(1, initialPage);
  const [activeLane, setActiveLane] = useState<ProblemLane | "all">(startLane);
  const [show, setShow] = useState<ProjectShow | "all">(activeShow);
  const [search, setSearch] = useState(initialSearch);
  const [page, setPage] = useState(startPage);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  /** Index of the first card that "Show more" just added; it takes the focus. */
  const focusIndex = useRef<number | null>(null);

  const replaceQuery = useCallback((filters: Filters) => {
    if (typeof window === "undefined") return;
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${filterQuery(filters)}`);
  }, []);

  // The address wins over the props: "Show more" and the search box change it without asking the
  // server, so after Back the props can still describe the page as it was first loaded.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setActiveLane(problemLaneOrder.find((lane) => lane === params.get("focus")) ?? "all");
    setShow(parseProjectShow(params.get("show") ?? undefined) ?? "all");
    setPage(Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1));
    setSearch(params.get("q") ?? "");
  }, [startLane, activeShow, startPage, initialSearch]);

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
    replaceQuery({ page: 1, search: value, lane: activeLane, show });
  }, [activeLane, replaceQuery, show]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // "/" to focus search
      if (e.key === "/" && document.activeElement !== searchRef.current) {
        e.preventDefault();
        searchRef.current?.focus();
      }
      // Escape to clear search
      if (e.key === "Escape" && document.activeElement === searchRef.current) {
        handleSearchChange("");
        searchRef.current?.blur();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleSearchChange]);

  useEffect(() => {
    if (focusIndex.current === null) return;
    listRef.current?.children[focusIndex.current]?.querySelector("a")?.focus();
    focusIndex.current = null;
  }, [page]);

  const featuredProjects = useMemo(() => getCatalogFeaturedProjects(), []);
  const featuredCounts = useMemo(() => getFeaturedCounts(featuredProjects), [featuredProjects]);

  const scopedProjects = useMemo(
    () => sortForCatalog(
      activeDomain === "all"
        ? allProjects
        : allProjects.filter((project) => getProjectDomains(project).includes(activeDomain)),
    ),
    [activeDomain],
  );

  const showFeatured = activeDomain === "all" && activeLane === "all" && show === "all" && !search.trim();

  const listed = useMemo(() => {
    const query = search.trim().toLowerCase();
    return scopedProjects.filter((project) =>
      (activeLane === "all" || project.problemLane === activeLane) &&
      (show === "all" || matchesProjectShow(project, show)) &&
      (!query || projectSearchText(project).includes(query)) &&
      (!showFeatured || !featuredProjects.includes(project)));
  }, [activeLane, featuredProjects, scopedProjects, search, show, showFeatured]);

  const visible = listed.slice(0, page * BATCH_SIZE);
  const rest = listed.slice(visible.length);
  const isEmptyDomain = activeDomain !== "all" && scopedProjects.length === 0;
  const isFiltered = activeLane !== "all" || show !== "all" || Boolean(search.trim());

  const domainLabel = activeDomain === "all" ? "" : t(projectDomainMeta[activeDomain].labelKey);
  const focusLabel = activeLane === "all" ? t("focusAll") : t(`focus_${activeLane}`);

  const hrefWith = (change: Partial<Filters>) =>
    `${pathname}${filterQuery({ page: 1, search, lane: activeLane, show, ...change })}`;

  const handleShowMore = (event: MouseEvent<HTMLAnchorElement>) => {
    // A new tab or window still opens the longer list by its address.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    focusIndex.current = visible.length;
    setPage(page + 1);
    replaceQuery({ page: page + 1, search, lane: activeLane, show });
  };

  const handleClearFilters = () => {
    setActiveLane("all");
    setShow("all");
    setSearch("");
    setPage(1);
    replaceQuery({ page: 1, search: "", lane: "all", show: "all" });
  };

  return (
    <div className="w-full space-y-12 pb-12 pt-4">
      <header>
        <h1 className="heading-depth-lg font-[family-name:var(--font-script)] text-4xl font-bold leading-tight md:text-5xl">
          {activeDomain === "all" ? t("title") : domainLabel}
        </h1>
        <p className="mt-3 max-w-2xl text-lg leading-relaxed text-pretty">
          {t("intro", { count: scopedProjects.length, demos: getOpenDemoCount(scopedProjects) })}
        </p>
        {activeDomain === "all" && (
          <Link href="/projects/design-system" className={textLink}>
            {t("designSystemLink")}
            <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
          </Link>
        )}

        {!isEmptyDomain && (
          <div className="mt-5 space-y-3">
            <div className="relative max-w-xl">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                ref={searchRef}
                type="text"
                aria-label={t("searchLabel")}
                aria-keyshortcuts="/"
                placeholder={t("searchPlaceholder")}
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="h-12 w-full border border-foreground/60 bg-background pl-10 pr-4 text-base text-foreground placeholder:text-muted-foreground"
              />
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t("filterByState")}>
              <FilterLink href={hrefWith({ show: "all" })} active={show === "all"} count={scopedProjects.length}>
                {t("filterAll")}
              </FilterLink>
              {projectShowOrder.map((option) => (
                <FilterLink
                  key={option}
                  href={hrefWith({ show: option })}
                  active={show === option}
                  count={scopedProjects.filter((project) => matchesProjectShow(project, option)).length}
                >
                  {t(`show_${option}`)}
                </FilterLink>
              ))}
            </div>
            <details open={activeLane !== "all" || undefined} className="group/focus">
              <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                {t("browseByFocus")}: {focusLabel}
                <ChevronDown className="size-4 transition-transform group-open/focus:rotate-180" aria-hidden="true" />
              </summary>
              <div className="mt-1 flex flex-wrap gap-2" role="group" aria-label={t("browseByFocus")}>
                <FilterLink href={hrefWith({ lane: "all" })} active={activeLane === "all"}>
                  {t("focusAll")}
                </FilterLink>
                {problemLaneOrder.map((lane) => (
                  <FilterLink
                    key={lane}
                    href={hrefWith({ lane })}
                    active={activeLane === lane}
                    count={scopedProjects.filter((project) => project.problemLane === lane).length}
                  >
                    {t(`focus_${lane}`)}
                  </FilterLink>
                ))}
              </div>
            </details>
          </div>
        )}
      </header>

      {showFeatured && (
        <section aria-label={t("featured")}>
          <SectionHeading
            action={<span className="pb-1 text-sm text-muted-foreground">{t("featuredOfTotal", featuredCounts)}</span>}
          >
            {t("featured")}
          </SectionHeading>
          <ul className={`mt-5 ${cardGrid}`}>
            {featuredProjects.map((project) => (
              <ProjectCard key={project.slug} project={project} picture />
            ))}
          </ul>
        </section>
      )}

      {isEmptyDomain ? (
        <section className="border border-dashed border-border px-6 py-12">
          <h2 className="text-xl font-semibold tracking-tight">{t("domainEmptyTitle")}</h2>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground">{t("domainEmptyDescription")}</p>
        </section>
      ) : (
        <section aria-labelledby="project-list-title">
          <SectionHeading>
            <span id="project-list-title">{showFeatured ? t("otherProjects") : t("results")}</span>
          </SectionHeading>
          <p className="my-3 text-base text-muted-foreground" aria-live="polite" aria-atomic="true">
            {showFeatured
              ? t("otherProjectsCount", { count: listed.length })
              : `${listed.length} ${listed.length === 1 ? t("singleProject") : t("pluralProjects")}`}
            {show !== "all" && ` · ${t(`show_${show}`)}`}
            {activeLane !== "all" && ` · ${focusLabel}`}
            {search.trim() && ` ${t("matchingSearch")} "${search.trim()}"`}
            {rest.length > 0 && ` · ${t("shownCount", { shown: visible.length })}`}
          </p>

          {listed.length > 0 && (
            <ul ref={listRef} className={cardGrid}>
              {visible.map((project) => (
                <ProjectCard key={project.slug} project={project} />
              ))}
              {/* The rest of the list stays in the page as plain links for search engines. */}
              {rest.map((project) => (
                <li key={project.slug} hidden>
                  <Link href={{ pathname: "/projects/[slug]", params: { slug: project.slug } }}>{project.name}</Link>
                </li>
              ))}
            </ul>
          )}

          {rest.length > 0 && (
            <NextLink
              href={hrefWith({ page: page + 1 })}
              scroll={false}
              onClick={handleShowMore}
              className="mt-6 inline-flex min-h-12 w-full items-center justify-center border border-foreground px-6 text-base font-medium transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-auto"
            >
              {t("showMore", { count: Math.min(BATCH_SIZE, rest.length) })}
            </NextLink>
          )}

          {listed.length === 0 && (
            <div className="py-8">
              <p className="text-base">{t("noProjectsFound")}</p>
              {isFiltered && (
                <button type="button" onClick={handleClearFilters} className={textLink}>
                  {t("clearFilters")}
                </button>
              )}
            </div>
          )}
        </section>
      )}

      <footer className="border-t border-border pt-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1" role="group" aria-label={t("browseByDomain")}>
          <span className="text-sm text-muted-foreground">{t("browseByDomain")}</span>
          {getActiveProjectDomains().map((domain) => (
            <Link
              key={domain}
              href={{ pathname: "/projects/domains/[domain]", params: { domain } }}
              aria-current={activeDomain === domain ? "page" : undefined}
              className={textLink}
            >
              {t(projectDomainMeta[domain].labelKey)}
              <span className="text-sm tabular-nums">({getProjectsForDomain(domain).length})</span>
            </Link>
          ))}
          <Link href="/projects/domains" className={textLink}>
            {t("exploreAllDomains")}
          </Link>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link
            href="/contact"
            className="inline-flex min-h-12 items-center bg-primary px-6 text-base font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {t("getInTouch")}
          </Link>
          <Link href="/atlas" className={textLink}>
            {t("exploreAtlas")}
          </Link>
          <a href="https://github.com/bookchaowalit" target="_blank" rel="noopener noreferrer" className={textLink}>
            {t("github")}
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        </div>
      </footer>
    </div>
  );
}
