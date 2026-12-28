import type { ReactNode } from "react";

/** One heading style for the home sections: the notebook hand, straight and left-aligned, with an optional link on the right. */
export function SectionHeading({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1 border-b border-foreground pb-2">
      <h2 className="heading-depth-lg font-[family-name:var(--font-script)] text-3xl font-bold leading-tight md:text-4xl">
        {children}
      </h2>
      {action}
    </div>
  );
}

export const textLink =
  "inline-flex min-h-11 items-center gap-1 text-base underline underline-offset-4 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
