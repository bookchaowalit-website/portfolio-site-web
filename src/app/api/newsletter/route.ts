import { NextRequest, NextResponse } from 'next/server';
import { clientIp, verifyTurnstile } from '@/lib/turnstile';
import { isValidEmail, newsletterProvider, subscribe } from '@/lib/newsletter';

export const runtime = 'edge';

export async function POST(request: NextRequest) {
  try {
    // A body that is not a JSON object is the sender's mistake (400), not a server error.
    const { email, turnstileToken } = (await request.json().catch(() => null)) ?? {};
    const address = typeof email === 'string' ? email.trim() : email;

    if (!isValidEmail(address)) {
      return NextResponse.json({ error: 'Invalid email address' }, { status: 400 });
    }

    // No list configured: say so instead of pretending the address was saved.
    if (!newsletterProvider()) {
      return NextResponse.json(
        { error: 'Newsletter sign-up is not open yet.', code: 'NEWSLETTER_NOT_CONFIGURED' },
        { status: 503 }
      );
    }

    // Bot check before the address is added (anti-scraping plan L6). Fails closed in production.
    const human = await verifyTurnstile(turnstileToken, clientIp(request.headers));
    if (!human.ok) {
      return NextResponse.json(
        { error: 'Please complete the verification and try again', code: 'BOT_CHECK_FAILED' },
        { status: 403 }
      );
    }

    const result = await subscribe(address);
    if (!result.ok) {
      return NextResponse.json({ error: 'Failed to subscribe. Please try again.' }, { status: 502 });
    }
    return NextResponse.json({ success: true, message: 'Successfully subscribed!' });
  } catch {
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
