"use client";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/routing";
import { useLocale, useTranslations } from 'next-intl';
import { HeroTypingText } from "@/components/ui/hero-typing-text";
import { MixedTypographyTitle } from "@/components/ui/mixed-typography";
import { StickyNote } from "@/components/ui/notebook-elements";
import Image from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';
import { Lightbulb } from 'lucide-react';

export function HeroSection() {
  const t = useTranslations('home');
  const locale = useLocale();
  const reducedMotion = useReducedMotion();
  const heroSpacing = locale === 'th'
    ? "text-center space-y-6 pt-4 pb-24 md:space-y-8 md:pt-20 md:pb-36"
    : "text-center space-y-6 pt-4 pb-16 md:space-y-8 md:pt-20 md:pb-24";
  const headingTracking = locale === 'th'
    ? "tracking-[0.04em]"
    : "tracking-tight";

  return (
    <section className={heroSpacing}>
      {/* No entrance fade here: the h1 below is the LCP element and must be
          painted from the server HTML, not after hydration. */}
      <div className="space-y-4">
        <motion.div
          className="relative w-24 h-24 md:w-32 md:h-32 mx-auto"
          initial={reducedMotion ? false : { scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={reducedMotion ? { duration: 0 } : {
            type: "spring",
            stiffness: 260,
            damping: 20,
            delay: 0.1
          }}
        >
          <Image
            src="/profile-2026.webp"
            alt={t('heroAlt')}
            width={128}
            height={128}
            className="rounded-full object-cover"
            priority
            placeholder="blur"
            blurDataURL="data:image/webp;base64,UklGRpIAAABXRUJQVlA4WAoAAAAQAAAADwAADwAAQUxQSAwAAAABBxAREYiImP8AAFZQOCAYAAAANAEAnQEqEAAQAAUAAMACJbACdLoAAP7+FgAA"
          />
        </motion.div>

        <div className="relative md:py-4 overflow-visible">
          {/* 2026-11-18 UX review: the full name in Kalam 36px with
              leading-loose broke onto three lines on a 390px phone. The
              greeting now ends at "Book"; the full name is a second, smaller
              line inside the same h1, and the line-height is 1.25. */}
          <h1 className={`text-4xl md:text-6xl font-bold ${headingTracking} font-[family-name:var(--font-script)] leading-[1.25] pb-2 heading-depth-lg`}>
            <HeroTypingText
              greeting={t('greeting')}
              name={t('name')}
              delay={800}
              speed={80}
            />
            <span className="mt-2 block text-xl md:text-3xl font-normal text-muted-foreground leading-snug">
              {t('fullName')}
            </span>
          </h1>
        </div>

        <div className="relative space-y-4 md:space-y-6">
          <div>
            <MixedTypographyTitle as="h2"
              words={[
                { text: t('heroWord1'), style: "block", size: "lg" },
                { text: t('heroWord2'), style: "cursive", size: "lg" },
                { text: t('heroWord3'), style: "outlined", size: "md" },
                { text: <Lightbulb className="inline-block size-[0.9em]" aria-hidden="true" />, style: "shaded", size: "lg" }
              ]}
              className="mb-4"
            />
          </div>

          {/* Concrete value prop — immediately communicates what I do.
              No entrance fade: on /th this paragraph is the LCP element. */}
          <p className="text-lg md:text-xl text-muted-foreground max-w-lg mx-auto text-balance font-[family-name:var(--font-thai)]">
            {t('heroValueProp')}
          </p>
        </div>
      </div>

      <div className="flex gap-4 justify-center">
        <motion.div
          whileHover={reducedMotion ? undefined : { scale: 1.05 }}
          whileTap={reducedMotion ? undefined : { scale: 0.95 }}
        >
          <Button asChild size="lg">
            <Link href="/projects">{t('viewWork')}</Link>
          </Button>
        </motion.div>
        <motion.div
          whileHover={reducedMotion ? undefined : { scale: 1.05 }}
          whileTap={reducedMotion ? undefined : { scale: 0.95 }}
        >
          <Button variant="outline" size="lg" asChild>
            <Link href="/contact">{t('getInTouch')}</Link>
          </Button>
        </motion.div>
      </div>

      {/* After the buttons (2026-12-23 UX review): above them it pushed both
          buttons below the first phone screen, behind the consent bar. */}
      <div className="flex justify-center">
        <StickyNote color="pink" rotation={-1.5} className="max-w-md">
          <p className="text-sm text-foreground/80 text-center leading-relaxed" dangerouslySetInnerHTML={{ __html: t.raw('heroSubtitle') }} />
        </StickyNote>
      </div>
    </section>
  );
}
