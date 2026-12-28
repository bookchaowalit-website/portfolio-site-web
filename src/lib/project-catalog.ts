import type { AppProject } from "../data/app-projects.ts";
import { projectDemoState } from "./project-badge.ts";

// Order and "what can I open" filter of the /projects list. The best evidence comes first:
// a picture and a demo, then other demos, then work with no demo of its own, then offline, then retired.

export const projectShowOrder = ["demo", "prototype", "offline"] as const;
export type ProjectShow = (typeof projectShowOrder)[number];

/** Reads `?show=`; anything unknown means no filter. */
export function parseProjectShow(value: string | undefined): ProjectShow | undefined {
  return projectShowOrder.find((show) => show === value);
}

const isPrototype = (project: AppProject) =>
  project.status !== "archived" && (project.evidenceLevel === "Prototype" || project.evidenceLevel === "Experiment");

/** The groups overlap on purpose: a prototype can also have a demo that opens now. */
export function matchesProjectShow(project: AppProject, show: ProjectShow): boolean {
  const state = projectDemoState(project);
  if (show === "demo") return state === "demo";
  if (show === "offline") return state === "offline" || state === "retired";
  return isPrototype(project);
}

function catalogRank(project: AppProject): number {
  const state = projectDemoState(project);
  if (state === "demo") {
    if (project.previewImage) return 0;
    return isPrototype(project) ? 2 : 1;
  }
  return state === "none" ? 3 : state === "offline" ? 4 : 5;
}

/** Best evidence first; projects of the same kind keep the order of the data file. */
export function sortForCatalog(projects: readonly AppProject[]): AppProject[] {
  return [...projects].sort((a, b) => catalogRank(a) - catalogRank(b));
}
