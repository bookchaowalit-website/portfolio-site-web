"use client";

import { useEffect } from "react";
import { useLocale } from "next-intl";
import { RotateCcw, Home, type LucideIcon } from "lucide-react";
import { Link } from "@/i18n/routing";

type RouteErrorCopy = {
  titleEn: string;
  titleTh: string;
  messageEn: string;
  messageTh: string;
};

const ACTION_CLASS =
  "flex items-center justify-center gap-2 w-full px-4 py-2.5 border border-border bg-background hover:bg-muted font-[family-name:var(--font-doodle)] text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Notebook-style error card shared by the section `error.tsx` boundaries. */
export function RouteError({
  error,
  reset,
  icon: Icon,
  copy,
}: {
  error: Error & { digest?: string };
  reset: () => void;
  icon: LucideIcon;
  copy: RouteErrorCopy;
}) {
  const locale = useLocale();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container mx-auto px-4 py-16 flex items-center justify-center min-h-[60vh]">
      <div className="max-w-lg w-full relative">
        <div
          className="bg-muted border border-border p-8 space-y-6"
          style={{
            clipPath: "polygon(0% 0%, 95% 0%, 100% 5%, 100% 100%, 5% 100%, 0% 95%)",
          }}
        >
          <div className="absolute left-12 top-0 bottom-0 w-px bg-border/60" />
          <div className="absolute left-4 top-[20%] w-3 h-3 rounded-full border border-border/60 bg-background" />
          <div className="absolute left-4 top-[50%] w-3 h-3 rounded-full border border-border/60 bg-background" />
          <div className="absolute left-4 top-[80%] w-3 h-3 rounded-full border border-border/60 bg-background" />

          <div className="relative pl-8">
            <div className="text-center mb-6">
              <Icon className="mx-auto size-10 text-muted-foreground mb-3" />
              <h1 className="text-xl font-[family-name:var(--font-comic)] font-bold text-foreground mb-3">
                {locale === "en" ? copy.titleEn : copy.titleTh}
              </h1>
              <p className="text-sm text-muted-foreground font-[family-name:var(--font-doodle)]">
                {locale === "en" ? copy.messageEn : copy.messageTh}
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <button onClick={reset} className={ACTION_CLASS}>
                <RotateCcw className="size-3.5" />
                {locale === "en" ? "try again" : "ลองอีกครั้ง"}
              </button>
              <Link href="/" className={ACTION_CLASS}>
                <Home className="size-3.5" />
                {locale === "en" ? "go home" : "กลับหน้าแรก"}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
