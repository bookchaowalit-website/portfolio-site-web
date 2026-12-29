import { allProjects, getOpenDemoCount } from "./app-projects.ts";

/**
 * The project figures that prose quotes (page titles, FAQ answers, feeds, the web manifest).
 * They come from the catalogue, so the text cannot go stale when a card is added or a demo closes.
 */
export const projectCounts = {
  total: allProjects.length,
  openDemos: getOpenDemoCount(),
  categories: new Set(allProjects.map((project) => project.category)).size,
};
