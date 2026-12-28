"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { SectionHeading, textLink } from "@/components/lazy/section-heading";
import { getServices } from "@/data/services";
import { Link } from "@/i18n/routing";
import { useState, useMemo, useCallback } from "react";
import { TURNSTILE_SITE_KEY, TurnstileWidget } from "@/components/turnstile-widget";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, CheckCircle2, XCircle } from "lucide-react";

/** 16px on every screen, and an edge that is easy to see. */
const fieldClass = "border-foreground/60 text-base md:text-base";

const profiles = [
  { name: "GitHub", href: "https://github.com/bookchaowalit" },
  { name: "LinkedIn", href: "https://www.linkedin.com/in/chaowalit-greepoke-b687351a0/" },
  { name: "Twitter", href: "https://twitter.com/bookchaowalit" },
  { name: "Dev.to", href: "https://dev.to/bookchaowalit" },
  { name: "Medium", href: "https://medium.com/@bookchaowalit" },
  { name: "Upwork", href: "https://www.upwork.com/freelancers/~01bb8b7612ad1fd8bc" },
  { name: "Fastwork", href: "https://fastwork.com/user/bookchaowalit" },
];

type ContactFormData = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

type ContactTouched = Partial<Record<keyof ContactFormData, boolean>>;

export function ContactClient() {
  const t = useTranslations("contact");
  const locale = useLocale();
  const { services } = getServices(locale);

  const [formData, setFormData] = useState<ContactFormData>({
    name: "",
    email: "",
    subject: "",
    message: ""
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [botToken, setBotToken] = useState("");
  const [botReset, setBotReset] = useState(0);
  const [submitStatus, setSubmitStatus] = useState<{
    type: 'success' | 'error' | null;
    message: string;
  }>({ type: null, message: '' });

  const [touched, setTouched] = useState<ContactTouched>({});

  const getValidationErrors = useCallback((data: ContactFormData, fields: ContactTouched) => {
    const errs: Partial<Record<keyof ContactFormData, string>> = {};
    if (fields.name && data.name.trim().length < 2) errs.name = t("errorNameMin");
    if (fields.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errs.email = t("errorEmailInvalid");
    if (fields.subject && data.subject.trim().length < 3) errs.subject = t("errorSubjectMin");
    if (fields.message && data.message.trim().length < 10) errs.message = t("errorMessageMin");
    return errs;
  }, [t]);

  const errors = useMemo(() => {
    return getValidationErrors(formData, touched);
  }, [formData, touched, getValidationErrors]);

  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setTouched((prev) => ({ ...prev, [e.target.name]: true }));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    // Clear any previous status when user starts typing
    if (submitStatus.type) {
      setSubmitStatus({ type: null, message: '' });
    }
  };

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Mark all fields as touched to show any remaining errors
    const allFieldsTouched = { name: true, email: true, subject: true, message: true } satisfies ContactTouched;
    const submitErrors = getValidationErrors(formData, allFieldsTouched);
    setTouched(allFieldsTouched);
    if (Object.keys(submitErrors).length > 0) {
      setSubmitStatus({ type: 'error', message: t("errorFixErrors") });
      return;
    }
    if (TURNSTILE_SITE_KEY && !botToken) {
      // The widget has not produced a token yet (or needs a click): do not send a request that will be refused.
      setSubmitStatus({ type: 'error', message: t("verifyPending") });
      return;
    }
    setIsSubmitting(true);
    setSubmitStatus({ type: null, message: '' });

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        // locale feeds the anonymous contact_sent count (KPI-O-01).
        body: JSON.stringify({ ...formData, locale, turnstileToken: botToken }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        setSubmitStatus({
          type: 'success',
          message: data.message || t("successMessage")
        });
        // Clear form on success
        setFormData({ name: "", email: "", subject: "", message: "" });
      } else {
        const message = data.code === 'CONTACT_SERVICE_UNAVAILABLE'
          ? t('errorServiceUnavailable')
          : data.error || t('errorMessage');
        setSubmitStatus({
          type: 'error',
          message
        });
      }
    } catch (error) {
      console.error('Form submission error:', error);
      setSubmitStatus({
        type: 'error',
        message: t("errorNetwork")
      });
    } finally {
      setBotReset((n) => n + 1); // tokens are single-use
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full pb-12 pt-4">
      <header className="max-w-2xl">
        <h1 className="heading-depth-lg font-[family-name:var(--font-script)] text-4xl font-bold leading-tight md:text-5xl">
          {t("title")}
        </h1>
        <p className="mt-3 text-lg leading-relaxed text-pretty">{t("intro")}</p>
      </header>

      <div className="mt-8 grid grid-cols-1 items-start gap-12 lg:grid-cols-[5fr_4fr] lg:gap-14">
        <section aria-labelledby="contact-form-title">
          <SectionHeading>
            <span id="contact-form-title">{t("sendMessage")}</span>
          </SectionHeading>
          <p className="mt-3 text-base text-muted-foreground">{t("formDescription")}</p>
          <div className="mt-6">
          {/* Status Message */}
          {submitStatus.type && (
            <div role="alert" aria-live="assertive" className={`mb-6 p-4 ${
              submitStatus.type === 'success'
                ? 'bg-muted border border-border text-foreground'
                : 'bg-muted border border-border text-foreground'
            }`}>
              <p className="text-base font-medium">
                {submitStatus.type === 'success' ? <CheckCircle2 className="w-4 h-4 inline mr-1" aria-hidden="true" /> : <XCircle className="w-4 h-4 inline mr-1" aria-hidden="true" />}
                {submitStatus.message}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">{t("name")}</Label>
              <Input
                id="name"
                className={fieldClass}
                name="name"
                type="text"
                placeholder={t("namePlaceholder")}
                maxLength={120}
                value={formData.name}
                onChange={handleChange}
                onBlur={handleBlur}
                required
                disabled={isSubmitting}
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'name-error' : undefined}
              />
              {errors.name && <p id="name-error" className="text-sm text-destructive" role="alert">{errors.name}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">{t("email")}</Label>
              <Input
                id="email"
                className={fieldClass}
                name="email"
                type="email"
                placeholder={t("emailPlaceholder")}
                maxLength={254}
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                required
                disabled={isSubmitting}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'email-error' : undefined}
              />
              {errors.email && <p id="email-error" className="text-sm text-destructive" role="alert">{errors.email}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="subject">{t("subject")}</Label>
              <Input
                id="subject"
                className={fieldClass}
                name="subject"
                type="text"
                placeholder={t("subjectPlaceholder")}
                maxLength={200}
                value={formData.subject}
                onChange={handleChange}
                onBlur={handleBlur}
                required
                disabled={isSubmitting}
                aria-invalid={!!errors.subject}
                aria-describedby={errors.subject ? 'subject-error' : undefined}
              />
              {errors.subject && <p id="subject-error" className="text-sm text-destructive" role="alert">{errors.subject}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="message">{t("message")}</Label>
              <Textarea
                id="message"
                name="message"
                placeholder={t("messagePlaceholder")}
                className={`min-h-32 ${fieldClass}`}
                maxLength={5000}
                value={formData.message}
                onChange={handleChange}
                onBlur={handleBlur}
                required
                disabled={isSubmitting}
                aria-invalid={!!errors.message}
                aria-describedby={errors.message ? 'message-error' : undefined}
              />
              {errors.message && <p id="message-error" className="text-sm text-destructive" role="alert">{errors.message}</p>}
            </div>

            <TurnstileWidget onToken={setBotToken} resetKey={botReset} action="contact" compactWhenNarrow />

            <Button type="submit" className="h-12 w-full text-base" disabled={isSubmitting} aria-busy={isSubmitting}>
              {isSubmitting ? (
                <>
                  <div
                    className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground"
                    aria-hidden="true"
                  />
                  {t("sending")}
                </>
              ) : (
                t("sendButton")
              )}
            </Button>
          </form>
          </div>
        </section>

        <div className="space-y-10">
          <section aria-labelledby="contact-info-title">
            <SectionHeading>
              <span id="contact-info-title">{t("contactInfo")}</span>
            </SectionHeading>
            <dl className="mt-3 text-base">
              <div className="flex flex-col min-[360px]:flex-row min-[360px]:items-center min-[360px]:gap-x-3">
                <dt className="w-16 shrink-0 text-sm text-muted-foreground">{t("email")}</dt>
                <dd>
                  <a href="mailto:bookchaowalit.work@gmail.com" className={textLink}>
                    bookchaowalit.work@gmail.com
                  </a>
                </dd>
              </div>
              <div className="flex flex-col min-[360px]:flex-row min-[360px]:items-center min-[360px]:gap-x-3">
                <dt className="w-16 shrink-0 text-sm text-muted-foreground">{t("phone")}</dt>
                <dd>
                  <a href="tel:+66654169146" className={textLink}>
                    +66 65-416-9146
                  </a>
                </dd>
              </div>
              <div className="flex min-h-11 flex-col min-[360px]:flex-row min-[360px]:items-center min-[360px]:gap-x-3">
                <dt className="w-16 shrink-0 text-sm text-muted-foreground">{t("location")}</dt>
                <dd>{t("locationDetails")}</dd>
              </div>
            </dl>
          </section>

          {/* The names come from the services page, so this list never offers something that is not sold there. */}
          <section aria-labelledby="contact-help-title">
            <SectionHeading>
              <span id="contact-help-title">{t("whatICanHelp")}</span>
            </SectionHeading>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-base">
              {services.map((service) => (
                <li key={service.id}>{service.name}</li>
              ))}
            </ul>
            <Link href="/services" className={`mt-2 ${textLink}`}>
              {t("seeServices")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </section>

          <section aria-labelledby="contact-profiles-title">
            <SectionHeading>
              <span id="contact-profiles-title">{t("elsewhere")}</span>
            </SectionHeading>
            <ul className="mt-3 flex flex-wrap gap-x-6">
              {profiles.map((profile) => (
                <li key={profile.name}>
                  <a href={profile.href} target="_blank" rel="noopener noreferrer" className={textLink}>
                    {profile.name}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
