import type { ProblemLane } from "@/data/app-projects";

// Maps each problem lane to a SketchyFrame variant (from notebook-elements.tsx),
// grouping lanes by feel: decisions/growth read as structured & measurable,
// solo-ops/dev-ai as technical & operational, knowledge/experience as organic & human.
export const laneFrameVariant: Record<ProblemLane, "dashed" | "double" | "wavy"> = {
  decisions: "double",
  growth: "double",
  "solo-ops": "dashed",
  "dev-ai": "dashed",
  knowledge: "wavy",
  experience: "wavy",
};
