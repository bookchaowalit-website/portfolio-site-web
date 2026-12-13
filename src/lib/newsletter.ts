// Newsletter sign-up (goal #24, 2026-12-13). Kit is the list the owner chose; Resend audiences
// stay as the older option. With neither configured the form is hidden and the API refuses,
// so nobody is told "subscribed" while their address goes nowhere.

export type NewsletterProvider = "kit" | "resend";
type Env = Record<string, string | undefined>;
export type SubscribeResult = { ok: true } | { ok: false; status: number };

const KIT_API = "https://api.kit.com/v4";
const RESEND_API = "https://api.resend.com";

export function newsletterProvider(env: Env = process.env): NewsletterProvider | null {
  if (env.KIT_API_KEY && env.KIT_FORM_ID) return "kit";
  if (env.RESEND_API_KEY && env.RESEND_AUDIENCE_ID) return "resend";
  return null;
}

export function isValidEmail(value: unknown): value is string {
  return typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

// Kit v4: the subscriber must exist before it can be added to a form; adding it to the form
// is what sends the form's incentive email (the checklist).
export async function subscribeKit(
  email: string,
  apiKey: string,
  formId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<SubscribeResult> {
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
    "X-Kit-Api-Key": apiKey,
  };
  const body = JSON.stringify({ email_address: email });
  const created = await fetchImpl(`${KIT_API}/subscribers`, { method: "POST", headers, body });
  if (!created.ok) return { ok: false, status: created.status };
  const added = await fetchImpl(`${KIT_API}/forms/${encodeURIComponent(formId)}/subscribers`, {
    method: "POST",
    headers,
    body,
  });
  if (!added.ok) return { ok: false, status: added.status };
  return { ok: true };
}

export async function subscribeResend(
  email: string,
  apiKey: string,
  audienceId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<SubscribeResult> {
  const res = await fetchImpl(`${RESEND_API}/audiences/${encodeURIComponent(audienceId)}/contacts`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ email }),
  });
  if (res.ok) return { ok: true };
  const data = (await res.json().catch(() => ({}))) as { message?: string };
  if (res.status === 400 && data.message?.includes("already")) return { ok: true };
  return { ok: false, status: res.status };
}

export async function subscribe(email: string, env: Env = process.env, fetchImpl: typeof fetch = fetch) {
  const provider = newsletterProvider(env);
  if (provider === "kit") return subscribeKit(email, env.KIT_API_KEY!, env.KIT_FORM_ID!, fetchImpl);
  if (provider === "resend") return subscribeResend(email, env.RESEND_API_KEY!, env.RESEND_AUDIENCE_ID!, fetchImpl);
  return { ok: false, status: 503 } as SubscribeResult;
}
