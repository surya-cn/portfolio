import { createHmac, timingSafeEqual } from "crypto";

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

interface BucketStore {
  buckets: Map<string, number[]>;
}

const MAX_BUCKETS = 2000;
const COOKIE_NAME = "lgxd_contact_rl";

declare global {
  // eslint-disable-next-line no-var
  var __portfolioRateLimitStore: BucketStore | undefined;
}

function getStore(): Map<string, number[]> {
  if (!globalThis.__portfolioRateLimitStore) {
    globalThis.__portfolioRateLimitStore = { buckets: new Map() };
  }
  return globalThis.__portfolioRateLimitStore.buckets;
}

function pruneAndRead(key: string, windowMs: number, now: number): number[] {
  const store = getStore();
  const cutoff = now - windowMs;
  const existing = store.get(key);
  if (!existing || existing.length === 0) {
    return [];
  }
  const active = existing.filter((ts) => ts > cutoff);
  if (active.length === 0) {
    store.delete(key);
  } else if (active.length !== existing.length) {
    store.set(key, active);
  }
  return active;
}

function evictIfNeeded(now: number): void {
  const store = getStore();
  if (store.size < MAX_BUCKETS) return;
  const maxAgeCutoff = now - 24 * 60 * 60 * 1000;
  for (const [key, timestamps] of Array.from(store.entries())) {
    if (timestamps.length === 0 || timestamps[timestamps.length - 1] <= maxAgeCutoff) {
      store.delete(key);
    }
  }
  if (store.size >= MAX_BUCKETS) {
    const oldestKey = store.keys().next().value;
    if (oldestKey) store.delete(oldestKey);
  }
}

export function peekRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  now: number = Date.now(),
): RateLimitResult {
  const active = pruneAndRead(key, windowMs, now);
  const remaining = Math.max(0, maxRequests - active.length);
  const oldest = active[0];
  const resetAt = oldest !== undefined ? oldest + windowMs : now + windowMs;
  const retryAfterSeconds =
    active.length >= maxRequests ? Math.max(1, Math.ceil((resetAt - now) / 1000)) : 0;

  return {
    allowed: active.length < maxRequests,
    limit: maxRequests,
    remaining,
    resetAt,
    retryAfterSeconds,
  };
}

export function recordRateLimitHit(
  key: string,
  windowMs: number,
  now: number = Date.now(),
): void {
  const store = getStore();
  evictIfNeeded(now);
  const active = pruneAndRead(key, windowMs, now);
  active.push(now);
  store.set(key, active);
}

export function consumeRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  now: number = Date.now(),
): RateLimitResult {
  const current = peekRateLimit(key, maxRequests, windowMs, now);
  if (!current.allowed) {
    return current;
  }
  recordRateLimitHit(key, windowMs, now);
  return {
    allowed: true,
    limit: maxRequests,
    remaining: Math.max(0, current.remaining - 1),
    resetAt: current.resetAt,
    retryAfterSeconds: 0,
  };
}

export function getClientIp(req: Request): string {
  const headers = req.headers;
  const vercelIp = headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  const cfIp = headers.get("cf-connecting-ip")?.trim();
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = headers.get("x-real-ip")?.trim();
  return vercelIp || cfIp || forwarded || realIp || "unknown";
}

function getSigningSecret(): string {
  return (
    process.env.CONTACT_RATE_LIMIT_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    process.env.RESEND_API_KEY ||
    "portfolio-contact-rate-limit-fallback"
  );
}

function signPayload(payload: string): string {
  return createHmac("sha256", getSigningSecret()).update(payload).digest("hex");
}

function parseCookies(header: string | null): Record<string, string> {
  if (!header) return {};
  const out: Record<string, string> = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export interface ContactCookieState {
  cooldownUntilMs: number;
  hourCount: number;
  hourWindowStartMs: number;
}

export function readContactCooldownCookie(
  req: Request,
  now: number = Date.now(),
): { blocked: boolean; retryAfterSeconds: number; state: ContactCookieState } {
  const fallback: ContactCookieState = {
    cooldownUntilMs: 0,
    hourCount: 0,
    hourWindowStartMs: now,
  };
  const cookies = parseCookies(req.headers.get("cookie"));
  const raw = cookies[COOKIE_NAME];
  if (!raw) return { blocked: false, retryAfterSeconds: 0, state: fallback };

  const parts = raw.split(".");
  if (parts.length !== 4) {
    return { blocked: false, retryAfterSeconds: 0, state: fallback };
  }

  const [cooldownStr, countStr, windowStartStr, sig] = parts;
  const payload = `${cooldownStr}.${countStr}.${windowStartStr}`;
  const expected = signPayload(payload);
  try {
    const sigBuf = Buffer.from(sig, "hex");
    const expBuf = Buffer.from(expected, "hex");
    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
      return { blocked: false, retryAfterSeconds: 0, state: fallback };
    }
  } catch {
    return { blocked: false, retryAfterSeconds: 0, state: fallback };
  }

  const cooldownUntilMs = Number(cooldownStr);
  const hourCount = Number(countStr);
  const hourWindowStartMs = Number(windowStartStr);
  if (
    !Number.isFinite(cooldownUntilMs) ||
    !Number.isFinite(hourCount) ||
    !Number.isFinite(hourWindowStartMs)
  ) {
    return { blocked: false, retryAfterSeconds: 0, state: fallback };
  }

  const hourElapsed = now - hourWindowStartMs >= 60 * 60 * 1000;
  const normalizedState: ContactCookieState = hourElapsed
    ? { cooldownUntilMs, hourCount: 0, hourWindowStartMs: now }
    : { cooldownUntilMs, hourCount, hourWindowStartMs };

  if (now < normalizedState.cooldownUntilMs) {
    return {
      blocked: true,
      retryAfterSeconds: Math.max(1, Math.ceil((normalizedState.cooldownUntilMs - now) / 1000)),
      state: normalizedState,
    };
  }

  return { blocked: false, retryAfterSeconds: 0, state: normalizedState };
}

export function buildContactCooldownCookie(
  prev: ContactCookieState,
  now: number = Date.now(),
  shortCooldownMs: number = 60_000,
  maxPerHour: number = 3,
): { name: string; value: string; maxAgeSeconds: number } {
  const hourElapsed = now - prev.hourWindowStartMs >= 60 * 60 * 1000;
  const hourWindowStartMs = hourElapsed ? now : prev.hourWindowStartMs;
  const hourCount = (hourElapsed ? 0 : prev.hourCount) + 1;
  const hourResetAt = hourWindowStartMs + 60 * 60 * 1000;
  const cooldownUntilMs =
    hourCount >= maxPerHour ? Math.max(now + shortCooldownMs, hourResetAt) : now + shortCooldownMs;

  const payload = `${cooldownUntilMs}.${hourCount}.${hourWindowStartMs}`;
  const sig = signPayload(payload);
  return {
    name: COOKIE_NAME,
    value: `${payload}.${sig}`,
    maxAgeSeconds: 60 * 60,
  };
}
