// Cloudflare Turnstile check for the form endpoints (anti-scraping plan L6, 2026-11-29).
// The browser widget (src/components/turnstile-widget.tsx) gets a token; the route sends it here.
// Works in the Node and Edge runtimes (fetch + URLSearchParams only).

const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const OUR_DOMAIN = "bookchaowalit.com";
const MAX_TOKEN = 2048; // Cloudflare tokens are at most 2048 characters

export type TurnstileResult = { ok: true; skipped?: true } | { ok: false; reason: string };

type Env = Record<string, string | undefined>;
type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

function ourHostname(hostname: unknown): boolean {
  return typeof hostname === "string" && (hostname === OUR_DOMAIN || hostname.endsWith(`.${OUR_DOMAIN}`));
}

/**
 * Accept the request only when Cloudflare confirms the token for one of our hostnames.
 * Without a secret: any production runtime refuses (fail closed); Vercel preview, local development and tests skip.
 */
export async function verifyTurnstile(
  token: unknown,
  remoteIp: string | null,
  { env = process.env as Env, fetch: doFetch = fetch as FetchLike }: { env?: Env; fetch?: FetchLike } = {},
): Promise<TurnstileResult> {
  const secret = env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    // Preview deployments run on *.vercel.app, which the widget does not allow, so they carry no keys and
    // skip the check. Any other production runtime (Vercel or self-hosted) refuses without them.
    const production = env.VERCEL_ENV === "production" || (env.NODE_ENV === "production" && env.VERCEL_ENV !== "preview");
    return production ? { ok: false, reason: "not-configured" } : { ok: true, skipped: true };
  }
  if (typeof token !== "string" || !token || token.length > MAX_TOKEN) {
    return { ok: false, reason: "missing-token" };
  }
  const body = new URLSearchParams({ secret, response: token });
  if (remoteIp) body.set("remoteip", remoteIp);
  try {
    const res = await doFetch(SITEVERIFY, {
      method: "POST",
      body: body.toString(),
      headers: { "content-type": "application/x-www-form-urlencoded" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { ok: false, reason: `siteverify-${res.status}` };
    const data = (await res.json()) as { success?: boolean; hostname?: string };
    if (!data.success) return { ok: false, reason: "rejected" };
    if (!ourHostname(data.hostname)) return { ok: false, reason: "hostname" };
    return { ok: true };
  } catch {
    return { ok: false, reason: "unavailable" }; // fail closed
  }
}

/** The visitor's IP: Cloudflare's header first (the apex is proxied), then the first forwarded hop. */
export function clientIp(headers: Headers): string | null {
  const cf = headers.get("cf-connecting-ip");
  if (cf) return cf.trim();
  const forwarded = headers.get("x-forwarded-for");
  return forwarded ? forwarded.split(",")[0].trim() || null : null;
}
