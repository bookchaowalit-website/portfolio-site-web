# Contact form to CRM leads — bookchaowalit.com

**Purpose:** a contact message also becomes a row in the leads system, so it can
be followed up and counted, not only an email.

**Code status:** written and tested with made-up data, and **off**. The form
sends email only until all three variables below are set. No secrets are committed.

| Variable | Value |
|---|---|
| `CONTACT_LEADS_ENABLED` | exactly `true` |
| `LEADS_API_URL` | full `https://` address of the endpoint that creates a lead |
| `LEADS_API_TOKEN` | token for that API (sensitive; never `NEXT_PUBLIC_*`) |

## Flow

1. `/api/contact` checks the visitor and the fields, then sends the email.
2. If the email fails, the visitor sees the error and no lead is saved.
3. If it is accepted, the visitor gets the success answer. After that answer the
   server sends the lead (`src/lib/contact-lead.ts`): one try, 5 seconds.
4. If the leads API is down, slow or refuses, nothing changes for the visitor
   and the email is already sent. That lead is not saved later; the email is the record.

Request, with a made-up person:

```http
POST <LEADS_API_URL>
Authorization: Bearer <LEADS_API_TOKEN>
Content-Type: application/json

{
  "source": "portfolio-contact",
  "name": "Somchai Example",
  "email": "somchai@example.com",
  "subject": "Website quote",
  "message": "A made-up message"
}
```

Any 2xx answer counts as saved. IP address, bot-check token and page language are not sent.

## Before turning it on (owner)

1. Approve storing real contact messages, and decide how long leads are kept and
   how one is deleted on request.
2. Compare the request above with the leads API: path, sign-in and field names.
   If they differ, change `recordContactLead` and its tests.
3. Update `privacy.general.date` in `messages/en.json` and `messages/th.json` to
   the day it goes on. The lines about the CRM appear by themselves with the switch.
4. Set the three variables in Vercel for **Production** only, then redeploy. The
   privacy page is made at build time, so a redeploy is what updates its text.
5. Send one message with your own address. Check the email, the lead and `/privacy`.

To turn it off, remove `CONTACT_LEADS_ENABLED` and redeploy. Leads already saved stay in the CRM.

## Non-claims

- Not tested against the real leads API; its request format is not recorded in
  this repository. The tests use a stand-in on the same machine.
