import type { AppProject, ProjectCategory, EvidenceLevel, ProblemLane } from "./app-projects.ts";
import type { ProjectText } from "./project-text-th.ts";
import source from "./products.json" with { type: "json" };

/**
 * The studio's own products. products.json is written by the product registry
 * (`product_quality.py cards`, see its `source` field): change a text there, not here.
 */
type Text = { description: string; promise: string; problem: string; challenge: string; solution: string; result: string; tradeoff: string };
type Card = {
  slug: string; name: string; category: string; problemLane: string; evidenceLevel: string;
  url: string; previewImage: string; repo?: string; tech: string[]; en: Text; th: Text;
};

const HOME_CARDS = 3;
const cards: Card[] = source.products;

const words = ({ description, promise, problem, ...caseStudy }: Text): ProjectText => ({ description, promise, problem, caseStudy });

/** "Suanklang (ส่วนกลาง)": the site shows one name in both languages, so the Thai one leads the Thai description. */
const names = (card: Card) => {
  const [, name, thai] = /^(.*?)\s*\((.*)\)$/.exec(card.name) ?? [undefined, card.name, ""];
  return { name, thai };
};

export const productEntries: Omit<AppProject, "githubUrl" | "sourceUnavailable">[] = cards.map((card, index) => ({
  slug: card.slug,
  name: names(card).name,
  category: card.category as ProjectCategory,
  problemLane: card.problemLane as ProblemLane,
  evidenceLevel: card.evidenceLevel as EvidenceLevel,
  url: card.url,
  previewImage: card.previewImage,
  repo: card.repo,
  tech: card.tech,
  status: "live",
  featured: true,
  // After the three cards of the home page, before every other featured card.
  featuredRank: HOME_CARDS + (index + 1) / 100,
  ...words(card.en),
}));

export const productTextTh: Record<string, ProjectText> = Object.fromEntries(cards.map((card) => {
  const text = words(card.th);
  const { thai } = names(card);
  return [card.slug, thai ? { ...text, description: `${thai}: ${text.description}` } : text];
}));
