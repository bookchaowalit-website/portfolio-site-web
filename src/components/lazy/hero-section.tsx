import Image from "next/image";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/routing";

// First screen: who, what you can hire me for, and the two next steps. No typing effect, rotation or
// entrance motion: the heading and the paragraph are the LCP elements and must be in the server HTML.
export function HeroSection() {
  const t = useTranslations("home");

  return (
    <section className="grid items-center gap-12 pt-6 md:pt-14 lg:grid-cols-[7fr_5fr]">
      <div>
      <div className="flex items-center gap-4">
        <Image
          src="/profile-2026.webp"
          alt=""
          width={72}
          height={72}
          className="size-14 rounded-full object-cover md:size-[72px]"
          priority
        />
        <h1 className="heading-depth-lg font-[family-name:var(--font-script)] text-2xl leading-tight md:text-3xl">
          <span className="font-bold">{t("fullName")}</span>
        </h1>
      </div>

      <p className="mt-6 max-w-3xl text-3xl font-semibold leading-tight tracking-tight text-balance md:mt-8 md:text-5xl md:leading-[1.15] lg:text-[2.75rem] [&:lang(th)]:leading-[1.45] [&:lang(th)]:tracking-normal">
        {t("heroOffer")}
      </p>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground text-pretty">{t("heroValueProp")}</p>

      <div className="mt-7 flex flex-wrap gap-3">
        <Button asChild size="lg">
          <Link href="/services">{t("seeServices")}</Link>
        </Button>
        <Button variant="outline" size="lg" asChild>
          <Link href="/projects">{t("viewWork")}</Link>
        </Button>
      </div>
      </div>

      {/* Large screens only: on a phone the first project follows right after the buttons.
          Lazy, not preloaded, so a phone does not download a picture it never shows. */}
      <figure className="hidden lg:block">
        <a
          href="https://bookchaowalit.com/demos/serum.html"
          target="_blank"
          rel="noopener noreferrer"
          className="block border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
        >
          <Image src="/demos/serum/rose-evening.webp" alt={t("heroPictureAlt")} width={1600} height={900} className="aspect-[4/3] w-full object-cover" unoptimized loading="lazy" fetchPriority="high" />
        </a>
        <figcaption className="mt-3 font-[family-name:var(--font-script)] text-lg leading-snug [&:lang(th)]:leading-[1.6]">{t("heroPictureCaption")}</figcaption>
      </figure>
    </section>
  );
}
