"use client";

// Cloudflare Turnstile widget for the contact and newsletter forms (anti-scraping plan L6).
// "interaction-only": most visitors see nothing; a box appears only when Cloudflare needs a click.
// Without NEXT_PUBLIC_TURNSTILE_SITE_KEY (local development) it renders nothing and the server skips the check.

import { useEffect, useRef } from "react";

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_ID = "cf-turnstile-script";
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/** Cloudflare's "flexible" widget has a minimum width of 300 px. */
const FLEXIBLE_MIN_WIDTH = 300;

export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

function loadScript(): Promise<TurnstileApi> {
  return new Promise((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src = SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    const failed = () => {
      script?.remove(); // let the next mount try again instead of waiting on a dead tag
      reject(new Error("turnstile"));
    };
    script.addEventListener("load", () => (window.turnstile ? resolve(window.turnstile) : failed()));
    script.addEventListener("error", failed);
  });
}

type Props = {
  /** Called with a fresh token, or "" when it expires or fails. */
  onToken: (token: string) => void;
  /** Change this value (e.g. after each submit) to get a new single-use token. */
  resetKey?: number;
  action?: string;
  /**
   * Draw the 150 px "compact" box while the form column is narrower than 300 px, and switch
   * when the column crosses that width. Only the contact form asks for this; the newsletter
   * forms keep the "flexible" box, drawn once.
   */
  compactWhenNarrow?: boolean;
};

export function TurnstileWidget({ onToken, resetKey = 0, action, compactWhenNarrow = false }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const tokenCb = useRef(onToken);
  tokenCb.current = onToken;

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !box.current) return;
    let cancelled = false;
    let api: TurnstileApi | null = null;
    let size: "compact" | "flexible" | null = null;
    // "flexible" fills the form's width but is never narrower than 300 px. With
    // compactWhenNarrow, a form column narrower than that (the contact form on a 320 px phone
    // is 208 px) gets the 150 px "compact" box, so the check never sticks out and makes the
    // page scroll sideways. Without it the box is always "flexible" and is drawn once.
    const sizeFor = (el: HTMLElement) =>
      compactWhenNarrow && el.clientWidth < FLEXIBLE_MIN_WIDTH ? "compact" : "flexible";
    const render = () => {
      if (cancelled || !api || !box.current) return;
      const wanted = sizeFor(box.current);
      if (widgetId.current && wanted === size) return;
      if (widgetId.current) {
        // The column crossed 300 px (a phone was turned, a window resized): draw the other box.
        api.remove(widgetId.current);
        widgetId.current = null;
        tokenCb.current(""); // the old box's token went with it
      }
      size = wanted;
      widgetId.current = api.render(box.current, {
        sitekey: TURNSTILE_SITE_KEY,
        action,
        appearance: "interaction-only",
        size,
        callback: (token: string) => tokenCb.current(token),
        "expired-callback": () => tokenCb.current(""),
        "error-callback": () => tokenCb.current(""),
      });
    };
    loadScript()
      .then((loaded) => {
        api = loaded;
        render();
      })
      .catch(() => tokenCb.current(""));
    const observer =
      compactWhenNarrow && typeof ResizeObserver !== "undefined" ? new ResizeObserver(render) : null;
    observer?.observe(box.current);
    return () => {
      cancelled = true;
      observer?.disconnect();
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [action, compactWhenNarrow]);

  useEffect(() => {
    if (resetKey && widgetId.current && window.turnstile) {
      tokenCb.current("");
      window.turnstile.reset(widgetId.current);
    }
  }, [resetKey]);

  if (!TURNSTILE_SITE_KEY) return null;
  return <div ref={box} className="w-full min-h-0" data-testid="turnstile" />;
}
