import { NextResponse } from 'next/server';
import { Resend } from 'resend';

import dns from 'dns/promises';

// Initialize Resend with API key (will use fallback if undefined for build environments)
const resend = new Resend(process.env.RESEND_API_KEY || 're_123456789');

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, email, message } = body;
    const subject = typeof body.subject === 'string' && body.subject.trim() ? body.subject.trim() : 'Portfolio enquiry';

    // Honeypot (shared field name with the 3D world and portfolio forms): bots fill it, people never see it.
    // Answer as if sent so bots learn nothing, but send nothing.
    if (body.routing_code_hp) {
      return NextResponse.json({ success: true });
    }

    if (!name || !email || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Basic regex validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Invalid email format' }, { status: 400 });
    }

    // Extract domain
    const domain = email.split('@')[1];

    // Common fake domains blocklist
    const fakeDomains = ['test.com', 'example.com', 'fake.com', 'email.com', 'domain.com'];
    if (fakeDomains.includes(domain.toLowerCase())) {
      return NextResponse.json({ error: 'Please use a real email address' }, { status: 400 });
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

    const { data, error } = await resend.emails.send({
      from: 'portfolio@thelazygeniusxd.com',
      to: ['contact@thelazygeniusxd.com'],
      replyTo: email,
      subject: `[Portfolio] ${subject}: ${name}`,
      text: `
Name: ${name}
Email: ${email}
Subject: ${subject}

Message:
${message}
      `,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, data });
  } catch (err) {
    console.error('Failed to send email:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
