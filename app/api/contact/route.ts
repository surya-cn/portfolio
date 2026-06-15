import { NextResponse } from 'next/server';
import { Resend } from 'resend';

// Initialize Resend with API key (will use fallback if undefined for build environments)
const resend = new Resend(process.env.RESEND_API_KEY || 're_123456789');

export async function POST(req: Request) {
  try {
    const { name, email, subject, message } = await req.json();

    if (!name || !email || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const { data, error } = await resend.emails.send({
      from: 'Portfolio Contact <onboarding@resend.dev>', // Resend testing domain
      to: ['suryankapali9@gmail.com'], // Replace with actual email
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
