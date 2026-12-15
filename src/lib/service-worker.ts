// Registers the Serwist service worker (src/app/sw.ts, built to public/sw.js).
// next.config.js turns off @serwist/next's own auto-registration: that code threw an
// unhandled rejection when /sw.js could not be fetched, and read `.waiting` from an undefined
// registration (Sentry PORTFOLIO-SITE-WEB-1 and -2). A missing service worker only means no
// offline cache, so it is logged as a warning and never thrown.

export const SW_URL = "/sw.js";

type Logger = Pick<Console, "warn">;

export async function registerServiceWorker(
  nav: Pick<Navigator, "serviceWorker"> | undefined = typeof navigator === "undefined" ? undefined : navigator,
  log: Logger = console,
): Promise<ServiceWorkerRegistration | undefined> {
  try {
    // Inside the try: reading navigator.serviceWorker itself throws a SecurityError in a
    // sandboxed frame.
    const container = nav?.serviceWorker;
    if (!container) return undefined;
    const registration = await container.register(SW_URL, { scope: "/" });
    // Some browsers resolve register() with nothing; that is "not registered", not an error.
    return registration ?? undefined;
  } catch (error) {
    log.warn("Service worker not registered; the site works without its offline cache.", error);
    return undefined;
  }
}
