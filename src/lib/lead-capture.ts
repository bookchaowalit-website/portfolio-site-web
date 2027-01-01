// Task #947/#1000: a contact-form lead also goes to the owner's CRM (server to server).
// Off unless LEADS_CAPTURE_ENABLED is exactly "true" and LEADS_CAPTURE_URL and LEADS_CAPTURE_TOKEN are set.
// The mail to the owner is still sent as before; this only adds the CRM copy. A CRM that is down or slow
// (short timeout) never changes the answer to the visitor. Nothing from the message is logged: only a fixed reason.
import { randomUUID } from 'node:crypto';

// Which text the visitor agreed to: LEAD_NOTICE in lead-capture-notice.ts, one version for each language. They must match
// LEAD_NOTICE_VERSIONS in sales-crm services/crm-api/agency.py; a new wording needs a new version in both places.
export const LEAD_NOTICE_VERSIONS = { th: 'portfolio-contact-th-v1', en: 'portfolio-contact-en-v1' } as const;
const DEFAULT_TIMEOUT_MS = 2500;
const PRODUCT = 'portfolio';
const MAX_NEED = 600;
const PATH_RE = /^\/[^\s?#@]{0,199}$/;
const UTM_RE = /^[a-z0-9][a-z0-9._-]{0,63}$/;
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'] as const;
const EMAIL_IN_TEXT_RE = /[^\s@<>/?&=]+@[^\s@<>/?&=]+\.[A-Za-z]{2,}/;

export type LeadEnv = Partial<Record<'LEADS_CAPTURE_ENABLED' | 'LEADS_CAPTURE_URL' | 'LEADS_CAPTURE_TOKEN', string>>;

export type LeadInput = {
  name: string;
  email: string;
  subject: string;
  message: string;
  locale: string;
  pagePath: unknown;
  utm: unknown;
  marketingConsent: boolean;
};

export function leadCaptureEnabled(env: LeadEnv = process.env as LeadEnv): boolean {
  return env.LEADS_CAPTURE_ENABLED === 'true' && httpsOrLoopback(env.LEADS_CAPTURE_URL) && Boolean(env.LEADS_CAPTURE_TOKEN?.trim());
}

function httpsOrLoopback(raw: string | undefined): boolean {
  if (!raw) return false;
  try {
    const url = new URL(raw.trim());
    if (url.username || url.password || url.hash) return false;
    return url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname));
  } catch {
    return false;
  }
}

// Path only: the page address without query or fragment, never an address with "@" in it.
export function leadPagePath(raw: unknown): string {
  if (typeof raw !== 'string') return '/contact';
  const path = raw.split(/[?#]/, 1)[0];
  return PATH_RE.test(path) && !EMAIL_IN_TEXT_RE.test(path) ? path : '/contact';
}

// The four campaign tags, read from the page address when the form is sent. Any other value is dropped.
export function leadUtm(raw: unknown): Partial<Record<(typeof UTM_KEYS)[number], string>> {
  const result: Partial<Record<(typeof UTM_KEYS)[number], string>> = {};
  if (!raw || typeof raw !== 'object') return result;
  for (const key of UTM_KEYS) {
    const value = (raw as Record<string, unknown>)[key];
    if (typeof value === 'string' && UTM_RE.test(value.trim().toLowerCase())) result[key] = value.trim().toLowerCase();
  }
  return result;
}

export function leadPayload(input: LeadInput) {
  const lang = input.locale === 'th' ? 'th' : 'en';
  return {
    name: input.name.trim(),
    company: 'ไม่ระบุ',
    email: input.email.trim().toLowerCase(),
    need: `${input.subject.trim()}\n\n${input.message.trim()}`.slice(0, MAX_NEED),
    vertical: 'technology',
    consent: true,
    notice_version: LEAD_NOTICE_VERSIONS[lang],
    submission_id: randomUUID().replaceAll('-', ''),
    product: PRODUCT,
    page_path: leadPagePath(input.pagePath),
    lang,
    marketing_consent: input.marketingConsent === true,
    test: false,
    attribution: leadUtm(input.utm),
  };
}

// Returns true only when the CRM took the lead (201 or a replay 200 answering "received").
// Never throws and never logs the payload.
export async function captureLead(
  input: LeadInput,
  {
    env = process.env as LeadEnv,
    fetchImpl = fetch,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  }: { env?: LeadEnv; fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<boolean> {
  if (!leadCaptureEnabled(env)) return false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(env.LEADS_CAPTURE_URL!.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.LEADS_CAPTURE_TOKEN!.trim()}` },
      body: JSON.stringify(leadPayload(input)),
      signal: controller.signal,
      redirect: 'error',
    });
    const data = (await response.json().catch(() => null)) as { status?: unknown } | null;
    if ((response.status === 201 || response.status === 200) && data?.status === 'received') return true;
    console.warn(`lead capture: not taken (status ${response.status})`);
    return false;
  } catch (error) {
    const reason = error instanceof Error && error.name === 'AbortError' ? 'timeout' : 'request failed';
    console.warn(`lead capture: not taken (${reason})`);
    return false;
  } finally {
    clearTimeout(timer);
  }
}
