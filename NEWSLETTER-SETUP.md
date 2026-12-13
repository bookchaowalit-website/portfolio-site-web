# Newsletter sign-up — bookchaowalit.com

**Purpose:** collect emails for the weekly AI + DevOps letter and send the free
25-point checklist (lead magnet) to each new subscriber. Plan: goal #24/#29
channel plan, 2026-12-13.

**Code status:** `/api/newsletter` adds the address to Kit when `KIT_API_KEY`
and `KIT_FORM_ID` are set, else to a Resend audience when `RESEND_API_KEY` and
`RESEND_AUDIENCE_ID` are set. With neither, the sign-up boxes on `/` and
`/blog` are not shown and the API answers 503 (it never claims a sign-up it
did not save). No secrets are committed.

## Steps (owner — needs a new account)

1. Make a free Kit account (kit.com). Sender name: `บุ๊ค | AI + DevOps`.
2. **Grow → Landing Pages & Forms → New form.** Turn on the *incentive email*
   and attach `checklist-ai-production-25.pdf` (or a link to it).
3. Copy the form ID (the number in the form URL) and make a v4 API key
   (**Settings → Developer**).
4. Store the key: `secret need /portfolio KIT_API_KEY --why "newsletter form"`,
   then put both in **Vercel → bookchaowalit-portfolio-frontend → Settings →
   Environment Variables** (Production): `KIT_API_KEY` (sensitive), `KIT_FORM_ID`.
5. Redeploy production. The boxes appear on the home page and `/blog`.
6. Sign up once with your own address and confirm the checklist email arrives.
   If it does not, add a Kit automation "subscribes to form → send email".

## Non-claims

- Not tested against a live Kit account yet (none exists on 2026-12-13); the
  unit test checks the two calls the code makes (`POST /v4/subscribers`, then
  `POST /v4/forms/{id}/subscribers`).
