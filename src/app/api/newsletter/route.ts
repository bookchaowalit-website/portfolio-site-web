import { NextRequest, NextResponse } from 'next/server';
import { clientIp, verifyTurnstile } from '@/lib/turnstile';

export const runtime = 'edge';

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const NEWSLETTER_AUDIENCE_ID = process.env.RESEND_AUDIENCE_ID;

export async function POST(request: NextRequest) {
  try {
    const { email, turnstileToken } = await request.json();

    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return NextResponse.json(
        { error: 'Invalid email address' },
        { status: 400 }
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

    // If Resend is configured, use it
    if (RESEND_API_KEY && NEWSLETTER_AUDIENCE_ID) {
      const res = await fetch('https://api.resend.com/audiences/' + NEWSLETTER_AUDIENCE_ID + '/contacts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${RESEND_API_KEY}`,
        },
        body: JSON.stringify({ email }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        // If contact already exists, still return success
        if (res.status === 400 && errorData.message?.includes('already')) {
          return NextResponse.json({ success: true, message: 'Already subscribed!' });
        }
        return NextResponse.json(
          { error: 'Failed to subscribe. Please try again.' },
          { status: 500 }
        );
      }

      return NextResponse.json({ success: true, message: 'Successfully subscribed!' });
    }

    // Fallback: just acknowledge the signup (for demo/dev)
    console.log('[Newsletter] New signup:', email);
    return NextResponse.json({
      success: true,
      message: 'Thanks for subscribing! Newsletter feature is being configured.',
    });
  } catch {
    return NextResponse.json(
      { error: 'Something went wrong. Please try again.' },
      { status: 500 }
    );
  }
}
