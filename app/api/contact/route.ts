import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import dns from 'dns/promises';
import { CONTACT_FORM_CONFIG } from '@/lib/content';
import {
  buildContactCooldownCookie,
  consumeRateLimit,
  getClientIp,
  peekRateLimit,
  readContactCooldownCookie,
  recordRateLimitHit,
} from '@/lib/rateLimit';

// Initialize Resend with API key (will use fallback if undefined for build environments)
const resend = new Resend(process.env.RESEND_API_KEY || 're_123456789');

const MINUTE_MS = 60 * 1000;
const FIFTEEN_MIN_MS = 15 * MINUTE_MS;
const DAY_MS = 24 * 60 * MINUTE_MS;

const FAKE_DOMAINS = new Set([
  'test.com',
  'example.com',
  'fake.com',
  'email.com',
  'domain.com',
]);

function formatWaitTime(seconds: number): string {
  if (seconds < 60) return `${seconds} second${seconds === 1 ? '' : 's'}`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'}`;
  const hours = Math.ceil(minutes / 60);
  return `${hours} hour${hours === 1 ? '' : 's'}`;
}

function rateLimitResponse(message: string, retryAfterSeconds: number, limit?: number) {
  const headers: Record<string, string> = {
    'Retry-After': String(retryAfterSeconds),
    'X-RateLimit-Remaining': '0',
  };
  if (limit !== undefined) {
    headers['X-RateLimit-Limit'] = String(limit);
  }
  return NextResponse.json(
    { error: message, retryAfter: retryAfterSeconds },
    { status: 429, headers },
  );
}

function stripHeaderBreaks(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

export async function POST(req: Request) {
  try {
    const now = Date.now();
    const ip = getClientIp(req);

    // Tier 1: Fast per-IP burst limiter before parsing JSON or querying DNS
    const burst = consumeRateLimit(`contact:burst:${ip}`, 6, MINUTE_MS, now);
    if (!burst.allowed) {
      return rateLimitResponse(
        `Too many requests. Please wait ${formatWaitTime(burst.retryAfterSeconds)} before trying again.`,
        burst.retryAfterSeconds,
        burst.limit,
      );
    }

    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    // Honeypot (shared field name with the 3D world and portfolio forms): bots fill it, people never see it.
    // Answer as if sent so bots learn nothing, but send nothing.
    if (body[CONTACT_FORM_CONFIG.honeypotFieldName]) {
      return NextResponse.json({ success: true });
    }

    const rawName = typeof body.name === 'string' ? stripHeaderBreaks(body.name) : '';
    const rawEmail = typeof body.email === 'string' ? stripHeaderBreaks(body.email) : '';
    const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
    const rawSubject =
      typeof body.subject === 'string' && stripHeaderBreaks(body.subject)
        ? stripHeaderBreaks(body.subject)
        : 'Portfolio enquiry';

    if (!rawName || !rawEmail || !rawMessage) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const { fields } = CONTACT_FORM_CONFIG;
    if (
      rawName.length > fields.name.maxLength ||
      rawEmail.length > fields.email.maxLength ||
      rawSubject.length > fields.subject.maxLength ||
      rawMessage.length > fields.message.maxLength
    ) {
      return NextResponse.json(
        { error: 'One or more fields exceed the allowed character limit' },
        { status: 400 },
      );
    }

    // Basic regex validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(rawEmail)) {
      return NextResponse.json({ error: 'Invalid email format' }, { status: 400 });
    }

    // Extract domain
    const normalizedEmail = rawEmail.toLowerCase();
    const domain = normalizedEmail.split('@')[1];

    // Common fake domains blocklist
    if (!domain || FAKE_DOMAINS.has(domain)) {
      return NextResponse.json({ error: 'Please use a real email address' }, { status: 400 });
    }

    // Tier 2: Send quotas (HMAC cooldown cookie + IP windows + email window + daily Resend circuit breaker)
    const cookieCheck = readContactCooldownCookie(req, now);
    if (cookieCheck.blocked) {
      return rateLimitResponse(
        `Please wait ${formatWaitTime(cookieCheck.retryAfterSeconds)} before sending another message.`,
        cookieCheck.retryAfterSeconds,
      );
    }

    const ip15Key = `contact:ip15:${ip}`;
    const ip24Key = `contact:ip24:${ip}`;
    const email15Key = `contact:email15:${normalizedEmail}`;
    const global24Key = 'contact:global24';

    const ip15 = peekRateLimit(ip15Key, 3, FIFTEEN_MIN_MS, now);
    if (!ip15.allowed) {
      return rateLimitResponse(
        `Too many messages sent recently. Please try again in ${formatWaitTime(ip15.retryAfterSeconds)}.`,
        ip15.retryAfterSeconds,
        ip15.limit,
      );
    }

    const ip24 = peekRateLimit(ip24Key, 6, DAY_MS, now);
    if (!ip24.allowed) {
      return rateLimitResponse(
        `Daily message limit reached for your connection. Please try again in ${formatWaitTime(ip24.retryAfterSeconds)}.`,
        ip24.retryAfterSeconds,
        ip24.limit,
      );
    }

    const email15 = peekRateLimit(email15Key, 2, FIFTEEN_MIN_MS, now);
    if (!email15.allowed) {
      return rateLimitResponse(
        `Please wait ${formatWaitTime(email15.retryAfterSeconds)} before sending another message from this email.`,
        email15.retryAfterSeconds,
        email15.limit,
      );
    }

    const global24 = peekRateLimit(global24Key, 80, DAY_MS, now);
    if (!global24.allowed) {
      return rateLimitResponse(
        'Contact form is temporarily at capacity. Please reach out via email directly.',
        global24.retryAfterSeconds,
        global24.limit,
      );
    }

    // Check DNS MX records to verify domain can receive mail
    try {
      const records = await dns.resolveMx(domain);
      if (!records || records.length === 0) {
        return NextResponse.json({ error: 'Email domain cannot receive mail' }, { status: 400 });
      }
    } catch (dnsError) {
      console.error('DNS MX lookup failed:', dnsError);
      return NextResponse.json({ error: 'Invalid email domain' }, { status: 400 });
    }

    // Record hits immediately prior to calling Resend so spam cannot bypass quota on parallel requests
    recordRateLimitHit(ip15Key, FIFTEEN_MIN_MS, now);
    recordRateLimitHit(ip24Key, DAY_MS, now);
    recordRateLimitHit(email15Key, FIFTEEN_MIN_MS, now);
    recordRateLimitHit(global24Key, DAY_MS, now);

    const { data, error } = await resend.emails.send({
      from: 'portfolio@thelazygeniusxd.com',
      to: ['contact@thelazygeniusxd.com'],
      replyTo: rawEmail,
      subject: `[Portfolio] ${rawSubject}: ${rawName}`,
      text: `
Name: ${rawName}
Email: ${rawEmail}
Subject: ${rawSubject}

Message:
${rawMessage}
      `,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const cookie = buildContactCooldownCookie(cookieCheck.state, now, 60_000, 3);
    const res = NextResponse.json({ success: true, cooldownSeconds: 60, data });
    res.cookies.set(cookie.name, cookie.value, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: cookie.maxAgeSeconds,
    });
    return res;
  } catch (err) {
    console.error('Failed to send email:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
