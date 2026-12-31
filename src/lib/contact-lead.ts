// Saves a delivered contact message as a lead in the CRM's leads API. Server only.
// Off unless CONTACT_LEADS_ENABLED is exactly "true" and the URL and token are set
// (CONTACT-LEADS-SETUP.md). The email is the delivery that counts: this runs after it,
// never throws, and logs a fixed reason only, so it cannot change the visitor's answer.

export const LEAD_SOURCE = "portfolio-contact";
const DEFAULT_TIMEOUT_MS = 5000;

type Env = Record<string, string | undefined>;
type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

type ContactLead = { name: string; email: string; subject: string; message: string };
type LeadResult = { ok: true } | { ok: false; reason: string };

/** The leads URL, or null when it is missing or would send personal data unencrypted over a network. */
function leadsUrl(env: Env): string | null {
  try {
    const url = new URL(env.LEADS_API_URL?.trim() ?? "");
    const local = url.protocol === "http:" && url.hostname === "127.0.0.1";
    return url.protocol === "https:" || local ? url.href : null;
  } catch {
    return null;
  }
}

/** The privacy page asks this too, so its text and what is stored follow the same switch. */
export function contactLeadsEnabled(env: Env = process.env as Env): boolean {
  return env.CONTACT_LEADS_ENABLED === "true" && Boolean(env.LEADS_API_TOKEN?.trim()) && leadsUrl(env) !== null;
}

export async function recordContactLead(
  lead: ContactLead,
  {
    env = process.env as Env,
    fetch: doFetch = fetch as FetchLike,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  }: { env?: Env; fetch?: FetchLike; timeoutMs?: number } = {},
): Promise<LeadResult> {
  const url = leadsUrl(env);
  if (!contactLeadsEnabled(env) || !url) return { ok: false, reason: "off" };

  let reason: string;
  try {
    const response = await doFetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.LEADS_API_TOKEN?.trim()}`,
      },
      // Field by field: a new form field is not stored until it is added here and to the privacy page.
      body: JSON.stringify({
        source: LEAD_SOURCE,
        name: lead.name,
        email: lead.email,
        subject: lead.subject,
        message: lead.message,
      }),
      redirect: "error", // never carry the message or the token to another address
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.ok) return { ok: true };
    reason = `status ${response.status}`;
  } catch (error) {
    // The error text can hold the URL, so only its kind is kept.
    reason = error instanceof Error && error.name === "TimeoutError" ? "timeout" : "request failed";
  }
  console.warn(`contact lead not saved (${reason})`);
  return { ok: false, reason };
}
