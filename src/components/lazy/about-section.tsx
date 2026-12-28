import { useTranslations } from "next-intl";
import { SectionHeading, textLink } from "@/components/lazy/section-heading";
import { Link } from "@/i18n/routing";

export function AboutSection() {
  const t = useTranslations("home");

  return (
    <section className="space-y-6">
      <SectionHeading action={<Link href="/about" className={textLink}>{t("learnMore")}</Link>}>
        {t("aboutTitle")}
      </SectionHeading>
      <p className="max-w-3xl text-lg leading-relaxed text-pretty">{t("aboutDescription")}</p>
    </section>
  );
}
