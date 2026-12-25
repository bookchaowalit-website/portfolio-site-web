"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

export function BackToTop() {
  const [visible, setVisible] = useState(false);
  const t = useTranslations('common');

  useEffect(() => {
    function toggle() {
      // After a full screen, so it never lies over the search box or a form at the top of a page.
      setVisible(window.scrollY > window.innerHeight);
    }
    window.addEventListener("scroll", toggle, { passive: true });
    toggle();
    return () => window.removeEventListener("scroll", toggle);
  }, []);

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <button
      onClick={scrollToTop}
      className={cn(
        "fixed bottom-[calc(1.5rem+var(--consent-bar-h,0px))] right-6 z-30 min-h-[44px] min-w-[44px] h-[44px] w-[44px] inline-flex items-center justify-center p-3 shadow-lg",
        "bg-primary text-primary-foreground hover:bg-primary/90",
        "transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"
      )}
      aria-label={t('backToTop')}
      // Hidden state is invisible, so keep it out of the tab order too.
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
    >
      <ArrowUp size={20} />
    </button>
  );
}
