"use client";

import { MixedTypographyTitle } from "@/components/ui/mixed-typography";
import { StickyNote, HandDrawnHighlight } from "@/components/ui/notebook-elements";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";

type TitleWords = ComponentProps<typeof MixedTypographyTitle>["words"];

/** Animated hero (title words + sticky note) shared by the "about" sub-pages. */
export function AboutHero({
  namespace,
  words,
  noteColor,
}: {
  namespace: string;
  words: TitleWords;
  noteColor: ComponentProps<typeof StickyNote>["color"];
}) {
  const t = useTranslations(namespace);
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      className="text-center space-y-8 py-8"
      initial={reducedMotion ? false : { opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reducedMotion ? { duration: 0 } : { duration: 0.8 }}
    >
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={reducedMotion ? { duration: 0 } : { duration: 0.6, delay: 0.2 }}
      >
        <MixedTypographyTitle as="h1"
          words={words}
          className="mb-6"
        />
      </motion.div>

      <motion.div
        className="max-w-lg mx-auto"
        initial={reducedMotion ? false : { opacity: 0, scale: 0.9, rotate: -1 }}
        animate={{ opacity: 1, scale: 1, rotate: 1 }}
        transition={reducedMotion ? { duration: 0 } : { duration: 0.8, delay: 0.4, ease: "backOut" }}
      >
        <StickyNote rotation={-1} className="text-center" color={noteColor}>
          <p className="text-sm text-foreground">
            {t.rich("heroStickNote", {
              yellow: (chunks) => <HandDrawnHighlight color="yellow">{chunks}</HandDrawnHighlight>,
              pink: (chunks) => <HandDrawnHighlight color="pink">{chunks}</HandDrawnHighlight>,
              green: (chunks) => <HandDrawnHighlight color="green">{chunks}</HandDrawnHighlight>
            })}
          </p>
        </StickyNote>
      </motion.div>
    </motion.div>
  );
}
