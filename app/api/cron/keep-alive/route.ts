import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = req.headers.get('authorization');
    const { searchParams } = new URL(req.url);
    const keyParam = searchParams.get('key');

    const isDev = process.env.NODE_ENV === 'development';

    // In production, strictly require CRON_SECRET authentication
    if (!isDev) {
      if (!cronSecret) {
        console.error('[keep-alive] CRON_SECRET is not configured in environment variables.');
        return NextResponse.json(
          { error: 'Server misconfiguration: CRON_SECRET not set' },
          { status: 500 }
        );
      }

      const isValid = authHeader === `Bearer ${cronSecret}` || keyParam === cronSecret;
      if (!isValid) {
        console.warn('[keep-alive] Unauthorized request received.');
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    } else {
      // In development, if CRON_SECRET is set, validate it; otherwise permit testing
      if (cronSecret) {
        const isValid = authHeader === `Bearer ${cronSecret}` || keyParam === cronSecret;
        if (!isValid) {
          return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
      }
    }

    const startTime = Date.now();

    // Cheap query on Supabase games table to register database activity
    const { error, count } = await supabaseAdmin
      .from('games')
      .select('id', { count: 'exact', head: true });

    if (error) {
      console.error('[keep-alive] Supabase query failed:', error);
      return NextResponse.json(
        {
          success: false,
          error: error.message,
          timestamp: new Date().toISOString(),
        },
        { status: 500 }
      );
    }

    const durationMs = Date.now() - startTime;
    console.log(`[keep-alive] Supabase ping succeeded (${durationMs}ms)`);

    return NextResponse.json({
      success: true,
      message: 'Supabase keep-alive ping successful',
      durationMs,
      timestamp: new Date().toISOString(),
      count: count ?? 0,
    });
  } catch (err) {
    console.error('[keep-alive] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : 'Internal Server Error',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  return GET(req);
}
