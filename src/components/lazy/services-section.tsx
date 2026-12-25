import { useLocale, useTranslations } from "next-intl";
import { SectionHeading, textLink } from "@/components/lazy/section-heading";
import { getServices } from "@/data/services";
import { Link } from "@/i18n/routing";

/** What can be bought, with the approved prices from src/data/services.ts. Details stay on /services. */
export function ServicesSection() {
  const t = useTranslations("home");
  const { services, intro } = getServices(useLocale());

  return (
    <section className="space-y-6">
      <SectionHeading action={<Link href="/services" className={textLink}>{t("servicesDetails")}</Link>}>
        {t("servicesTitle")}
      </SectionHeading>
      <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground text-pretty">{intro}</p>
      <ul className="divide-y divide-border border-b border-border">
        {services.map((service) => (
          <li key={service.id} className="grid gap-x-8 gap-y-1 py-5 md:grid-cols-[1fr_auto]">
            <div>
              <h3 className="text-xl font-semibold leading-snug">{service.name}</h3>
              <p className="mt-1 max-w-2xl text-base leading-relaxed text-muted-foreground text-pretty">{service.summary}</p>
            </div>
            <p className="text-base md:text-right">
              <span className="block text-xl font-semibold">{service.price}</span>
              <span className="text-muted-foreground">{service.time}</span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
