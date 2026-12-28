import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/lazy/section-heading";
import { Link } from "@/i18n/routing";

export function ContactSection() {
  const t = useTranslations("home");

  return (
    <section className="space-y-6">
      <SectionHeading>{t("contactTitle")}</SectionHeading>
      <p className="max-w-2xl text-lg leading-relaxed text-pretty">{t("contactText")}</p>
      <div className="flex flex-wrap gap-3">
        <Button size="lg" asChild>
          <Link href="/contact">{t("getInTouch")}</Link>
        </Button>
        <Button variant="outline" size="lg" asChild>
          <a href="mailto:bookchaowalit.work@gmail.com">{t("emailMe")}</a>
        </Button>
      </div>
    </section>
  );
}
