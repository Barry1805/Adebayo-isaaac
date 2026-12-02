import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Express, NextFunction, Request, Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { DecodedIdToken } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const DEFAULT_OWNER_EMAIL = 'moneyblaise120@gmail.com';
const DEFAULT_FROM_EMAIL = 'Isaac Adebayo <onboarding@resend.dev>';

const EMAIL_REGEX =
  /^[^\s@<>()[\]\\.,;:\s@"]+(?:\.[^\s@<>()[\]\\.,;:\s@"]+)*@(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/;
const BOOKING_REF_REGEX = /^DISC-[0-9]{6}$/;
const INQUIRY_REF_REGEX = /^IA-[0-9]{6}$/;
const DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const TIME_REGEX = /^[0-9]{1,2}:[0-9]{2}(\s?(AM|PM))?$/;

// ---------------------------------------------------------------------------
// Firebase Admin Auth Initialization (ID token verification only — needs no IAM)
// ---------------------------------------------------------------------------
function loadFirebaseProjectId(): string | null {
  const candidates = [
    path.resolve(__dirname, 'firebase-applet-config.json'),
    path.resolve(__dirname, '..', 'firebase-applet-config.json'),
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
  ];

  for (const configPath of candidates) {
    try {
      if (!fs.existsSync(configPath)) continue;
      const raw = JSON.parse(fs.readFileSync(configPath, 'utf8')) as { projectId?: string };
      const projectId = typeof raw.projectId === 'string' ? raw.projectId.trim() : '';
      if (projectId && projectId !== 'remixed-project-id') {
        return projectId;
      }
    } catch {
      // Try next candidate
    }
  }

  const envProjectId = (process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || '').trim();
  if (envProjectId && envProjectId !== 'remixed-project-id') {
    return envProjectId;
  }
  return null;
}

const firebaseProjectId = loadFirebaseProjectId();
const firebaseAdminApp = firebaseProjectId
  ? getApps().length
    ? getApp()
    : initializeApp({ projectId: firebaseProjectId })
  : null;

// ---------------------------------------------------------------------------
// Rate Limiting & Replay Guards
// ---------------------------------------------------------------------------
interface RateWindowEntry {
  timestamps: number[];
}

const notifyRateBuckets = new Map<string, RateWindowEntry>();
const sentRefCodes = new Map<string, number>();

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(
  buckets: Map<string, RateWindowEntry>,
  key: string,
  windowMs: number,
  maxRequests: number
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const entry = buckets.get(key) || { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((ts) => ts > cutoff);

  if (entry.timestamps.length >= maxRequests) {
    const oldest = entry.timestamps[0] || now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, entry);
    return { allowed: false, retryAfterSeconds };
  }

  entry.timestamps.push(now);
  buckets.set(key, entry);

  if (buckets.size > 2000) {
    for (const [k, v] of buckets.entries()) {
      const fresh = v.timestamps.filter((ts) => ts > cutoff);
      if (fresh.length === 0) buckets.delete(k);
    }
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

function isDuplicateReferenceCode(referenceCode: string): boolean {
  const now = Date.now();
  const ttlMs = 60 * 60 * 1000;
  for (const [code, ts] of sentRefCodes.entries()) {
    if (now - ts > ttlMs) sentRefCodes.delete(code);
  }
  if (sentRefCodes.has(referenceCode)) {
    return true;
  }
  sentRefCodes.set(referenceCode, now);
  return false;
}

// ---------------------------------------------------------------------------
// Sanitization & Email Helpers
// ---------------------------------------------------------------------------
function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function stripHeaderBreaks(value: string): string {
  return value.replace(/[\r\n\0]+/g, ' ').trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMultilineHtml(value: string): string {
  if (!value) return '<span style="color:#6b7280;">None provided</span>';
  return escapeHtml(value).replace(/\r?\n/g, '<br />');
}

function isValidEmail(email: string): boolean {
  return email.length > 3 && email.length <= 180 && !/[\r\n\0]/.test(email) && EMAIL_REGEX.test(email);
}

function getResendConfig() {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const isConfigured =
    apiKey.length > 0 &&
    apiKey !== 'MY_RESEND_API_KEY' &&
    !apiKey.includes('REPLACE_WITH');

  const rawOwner = stripHeaderBreaks(process.env.NOTIFICATION_OWNER_EMAIL || '');
  const ownerEmail = isValidEmail(rawOwner) ? rawOwner : DEFAULT_OWNER_EMAIL;

  const rawFrom = stripHeaderBreaks(process.env.RESEND_FROM_EMAIL || '');
  const fromEmail = rawFrom.length > 3 && rawFrom.includes('@') ? rawFrom : DEFAULT_FROM_EMAIL;

  return { apiKey, isConfigured, ownerEmail, fromEmail };
}

interface ResendSendParams {
  apiKey: string;
  from: string;
  to: string[];
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
}

interface ResendSendResult {
  ok: boolean;
  status: number;
  id?: string;
  errorMessage?: string;
}

async function sendResendEmail(params: ResendSendParams): Promise<ResendSendResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: stripHeaderBreaks(params.from),
        to: params.to.map((addr) => stripHeaderBreaks(addr)),
        ...(params.replyTo ? { reply_to: stripHeaderBreaks(params.replyTo) } : {}),
        subject: stripHeaderBreaks(params.subject),
        html: params.html,
        text: params.text,
      }),
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        errorMessage: typeof data.message === 'string' ? data.message : 'Email provider rejected request',
      };
    }

    return {
      ok: true,
      status: response.status,
      id: typeof data.id === 'string' ? data.id : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      errorMessage: err instanceof Error ? err.message : 'Network error contacting email provider',
    };
  } finally {
    clearTimeout(timeout);
  }
}

function buildBookingOwnerHtml(data: {
  referenceCode: string;
  clientName: string;
  clientEmail: string;
  company: string;
  environment: string;
  agendaTitle: string;
  date: string;
  time: string;
  timezone: string;
  notes: string;
}): string {
  return `
    <div style="font-family:Inter,system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
      <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:24px;">
        <div style="font-size:11px;font-family:monospace;text-transform:uppercase;letter-spacing:0.08em;color:#2563eb;margin-bottom:8px;">
          New Discovery Call Booking
        </div>
        <h1 style="margin:0 0 16px;font-size:20px;line-height:1.3;color:#0f172a;">
          ${escapeHtml(data.clientName)} booked ${escapeHtml(data.agendaTitle)}
        </h1>
        <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:20px;">
          <tr><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#64748b;width:150px;">Reference</td><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-family:monospace;font-weight:600;">${escapeHtml(data.referenceCode)}</td></tr>
          <tr><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Client</td><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;">${escapeHtml(data.clientName)}</td></tr>
          <tr><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Email</td><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;">${escapeHtml(data.clientEmail)}</td></tr>
          <tr><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Company</td><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;">${escapeHtml(data.company || 'Not specified')}</td></tr>
          <tr><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Environment</td><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;">${escapeHtml(data.environment)}</td></tr>
          <tr><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Topic</td><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;">${escapeHtml(data.agendaTitle)}</td></tr>
          <tr><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Date &amp; Time</td><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-weight:600;">${escapeHtml(data.date)} at ${escapeHtml(data.time)} (${escapeHtml(data.timezone)})</td></tr>
        </table>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px;font-size:13px;line-height:1.5;">
          <div style="font-size:11px;font-family:monospace;text-transform:uppercase;color:#64748b;margin-bottom:6px;">Client Notes</div>
          <div>${formatMultilineHtml(data.notes)}</div>
        </div>
      </div>
    </div>
  `.trim();
}

function buildBookingClientHtml(data: {
  referenceCode: string;
  clientName: string;
  agendaTitle: string;
  date: string;
  time: string;
  timezone: string;
  environment: string;
}): string {
  return `
    <div style="font-family:Inter,system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
      <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:24px;">
        <div style="font-size:11px;font-family:monospace;text-transform:uppercase;letter-spacing:0.08em;color:#059669;margin-bottom:8px;">
          Booking Confirmed &bull; ${escapeHtml(data.referenceCode)}
        </div>
        <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;color:#0f172a;">
          Your call with Isaac Adebayo is scheduled
        </h1>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#334155;">
          Hi ${escapeHtml(data.clientName)}, thank you for scheduling a session. Your slot is reserved with the details below.
        </p>
        <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:20px;">
          <tr><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#64748b;width:140px;">Reference</td><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-family:monospace;font-weight:600;">${escapeHtml(data.referenceCode)}</td></tr>
          <tr><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Agenda</td><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;">${escapeHtml(data.agendaTitle)}</td></tr>
          <tr><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Date</td><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-weight:600;">${escapeHtml(data.date)}</td></tr>
          <tr><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Time</td><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-weight:600;">${escapeHtml(data.time)} (${escapeHtml(data.timezone)})</td></tr>
          <tr><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Environment</td><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;">${escapeHtml(data.environment)}</td></tr>
        </table>
        <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">
          If you need to reschedule or share additional architecture context before the call, simply reply to this email with reference ${escapeHtml(data.referenceCode)}.
        </p>
      </div>
    </div>
  `.trim();
}

function buildInquiryOwnerHtml(data: {
  referenceCode: string;
  name: string;
  email: string;
  deployment: string;
  scope: string;
  message: string;
}): string {
  return `
    <div style="font-family:Inter,system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
      <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:24px;">
        <div style="font-size:11px;font-family:monospace;text-transform:uppercase;letter-spacing:0.08em;color:#2563eb;margin-bottom:8px;">
          New Project Inquiry
        </div>
        <h1 style="margin:0 0 16px;font-size:20px;line-height:1.3;color:#0f172a;">
          Inquiry from ${escapeHtml(data.name)}
        </h1>
        <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:20px;">
          <tr><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#64748b;width:140px;">Reference</td><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-family:monospace;font-weight:600;">${escapeHtml(data.referenceCode)}</td></tr>
          <tr><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Name</td><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;">${escapeHtml(data.name)}</td></tr>
          <tr><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Email</td><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;">${escapeHtml(data.email)}</td></tr>
          <tr><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Deployment</td><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;">${escapeHtml(data.deployment)}</td></tr>
          <tr><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Scope</td><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;">${escapeHtml(data.scope || 'Not specified')}</td></tr>
        </table>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px;font-size:13px;line-height:1.5;">
          <div style="font-size:11px;font-family:monospace;text-transform:uppercase;color:#64748b;margin-bottom:6px;">Message</div>
          <div>${formatMultilineHtml(data.message)}</div>
        </div>
      </div>
    </div>
  `.trim();
}

function buildInquiryClientHtml(data: {
  referenceCode: string;
  name: string;
  deployment: string;
  scope: string;
}): string {
  return `
    <div style="font-family:Inter,system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
      <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:24px;">
        <div style="font-size:11px;font-family:monospace;text-transform:uppercase;letter-spacing:0.08em;color:#059669;margin-bottom:8px;">
          Inquiry Received &bull; ${escapeHtml(data.referenceCode)}
        </div>
        <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;color:#0f172a;">
          Thanks for reaching out, ${escapeHtml(data.name)}
        </h1>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#334155;">
          Your Atlassian architecture inquiry (${escapeHtml(data.scope || 'Technical Assessment')} &mdash; ${escapeHtml(data.deployment)}) has been received under reference <strong>${escapeHtml(data.referenceCode)}</strong>. I personally review every message and will follow up shortly.
        </p>
        <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">
          If you have additional context or timelines to share, simply reply to this email.
        </p>
      </div>
    </div>
  `.trim();
}

// ---------------------------------------------------------------------------
// Auth & Origin Middleware
// ---------------------------------------------------------------------------
interface AuthenticatedRequest extends Request {
  adminIdentity?: DecodedIdToken;
}

function tryExtractHost(rawUrl: string | undefined): string {
  if (!rawUrl || !rawUrl.includes('://')) return '';
  try {
    return new URL(rawUrl).host.toLowerCase();
  } catch {
    return '';
  }
}

function verifySameOrigin(req: Request, res: Response, next: NextFunction): void {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    next();
    return;
  }

  const secFetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  if (secFetchSite === 'cross-site') {
    res.status(403).json({ ok: false, error: 'Cross-site state-changing request rejected' });
    return;
  }

  const originHeader = req.headers.origin;
  if (typeof originHeader === 'string' && originHeader.length > 0) {
    const originHost = tryExtractHost(originHeader);
    if (!originHost) {
      res.status(403).json({ ok: false, error: 'Invalid origin header' });
      return;
    }

    const allowedHosts = new Set<string>();
    const forwardedHostRaw = String(req.headers['x-forwarded-host'] || '');
    forwardedHostRaw
      .split(',')
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean)
      .forEach((h) => allowedHosts.add(h));

    if (req.headers.host) {
      allowedHosts.add(String(req.headers.host).trim().toLowerCase());
    }
    if (req.hostname) {
      allowedHosts.add(req.hostname.toLowerCase());
    }
    if (process.env.VERCEL_URL) {
      allowedHosts.add(process.env.VERCEL_URL.trim().toLowerCase());
    }

    const configuredAppHost = tryExtractHost(process.env.APP_URL);
    if (configuredAppHost) {
      allowedHosts.add(configuredAppHost);
    }

    if (!allowedHosts.has(originHost)) {
      res.status(403).json({ ok: false, error: 'Untrusted request origin' });
      return;
    }
  }

  next();
}

async function requireAdminFirebaseToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!firebaseAdminApp) {
    res.status(503).json({ ok: false, error: 'Authentication service is not initialized' });
    return;
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ ok: false, error: 'Missing Authorization Bearer token' });
    return;
  }

  const idToken = authHeader.slice(7).trim();
  if (!idToken) {
    res.status(401).json({ ok: false, error: 'Empty Authorization token' });
    return;
  }

  try {
    const decoded = await getAuth(firebaseAdminApp).verifyIdToken(idToken);
    const { ownerEmail } = getResendConfig();
    if (
      !decoded.email ||
      decoded.email.toLowerCase() !== ownerEmail.toLowerCase() ||
      decoded.email_verified !== true
    ) {
      res.status(403).json({ ok: false, error: 'Forbidden: verified owner identity required' });
      return;
    }
    req.adminIdentity = decoded;
    next();
  } catch {
    res.status(401).json({ ok: false, error: 'Invalid or expired authentication token' });
  }
}

// ---------------------------------------------------------------------------
// Express App Factory (Shared by server.ts and Vercel api/index.ts)
// ---------------------------------------------------------------------------
export function createApiApp(): Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Baseline security headers
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (req.path.startsWith('/api/')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      res.setHeader('Pragma', 'no-cache');
    }
    next();
  });

  app.use(express.json({ limit: '64kb' }));
  app.use('/api', verifySameOrigin);

  // Minimal public health probe (no secret/config exposure)
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Authenticated admin status endpoint (returns email relay readiness only)
  app.get(
    '/api/admin/status',
    requireAdminFirebaseToken,
    (_req: AuthenticatedRequest, res: Response) => {
      const { isConfigured: notificationsConfigured } = getResendConfig();
      res.json({ ok: true, notificationsConfigured });
    }
  );

  // -------------------------------------------------------------------------
  // Public Rate-Limited & Replay-Protected Notification Endpoints
  // -------------------------------------------------------------------------
  app.post('/api/notify-booking', async (req: Request, res: Response) => {
    const rate = checkRateLimit(notifyRateBuckets, `booking:${getClientIp(req)}`, 10 * 60 * 1000, 6);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({ ok: false, error: 'Too many requests. Please wait before submitting again.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.status(400).json({ ok: false, error: 'Invalid request payload' });
      return;
    }

    const referenceCode = stripHeaderBreaks(cleanString(body.referenceCode, 40));
    const clientName = stripHeaderBreaks(cleanString(body.clientName, 120));
    const clientEmail = stripHeaderBreaks(cleanString(body.clientEmail, 180));
    const company = stripHeaderBreaks(cleanString(body.company, 140));
    const environment = stripHeaderBreaks(cleanString(body.environment, 100)) || 'Atlassian Cloud';
    const agendaTitle = stripHeaderBreaks(cleanString(body.agendaTitle, 160)) || 'Discovery Call';
    const date = stripHeaderBreaks(cleanString(body.date, 20));
    const time = stripHeaderBreaks(cleanString(body.time, 10));
    const timezone = stripHeaderBreaks(cleanString(body.timezone, 80)) || 'UTC (GMT+0)';
    const notes = cleanString(body.notes, 2000);

    if (
      !BOOKING_REF_REGEX.test(referenceCode) ||
      !clientName ||
      !isValidEmail(clientEmail) ||
      !DATE_REGEX.test(date) ||
      !TIME_REGEX.test(time)
    ) {
      res.status(400).json({ ok: false, error: 'Missing or invalid booking fields' });
      return;
    }

    if (isDuplicateReferenceCode(referenceCode)) {
      res.status(429).json({ ok: false, error: 'Notification already dispatched for this booking reference.' });
      return;
    }

    const config = getResendConfig();
    if (!config.isConfigured) {
      res.status(200).json({ ok: false, skipped: true });
      return;
    }

    const ownerSubject = `New Call Booking (${referenceCode}): ${clientName} — ${date} ${time}`;
    const ownerText = [
      `New Discovery Call Booking (${referenceCode})`,
      `Client: ${clientName} (${clientEmail})`,
      `Company: ${company || 'Not specified'}`,
      `Environment: ${environment}`,
      `Topic: ${agendaTitle}`,
      `Date & Time: ${date} at ${time} (${timezone})`,
      `Notes: ${notes || 'None provided'}`,
    ].join('\n');

    const clientSubject = `Call Confirmed (${referenceCode}): ${agendaTitle} on ${date} at ${time}`;
    const clientText = [
      `Hi ${clientName},`,
      '',
      `Your discovery call with Isaac Adebayo is scheduled.`,
      `Reference: ${referenceCode}`,
      `Agenda: ${agendaTitle}`,
      `Date: ${date}`,
      `Time: ${time} (${timezone})`,
      `Environment: ${environment}`,
      '',
      'Reply to this email if you need to reschedule or share more context.',
    ].join('\n');

    const [ownerResult, clientResult] = await Promise.all([
      sendResendEmail({
        apiKey: config.apiKey,
        from: config.fromEmail,
        to: [config.ownerEmail],
        replyTo: clientEmail,
        subject: ownerSubject,
        html: buildBookingOwnerHtml({
          referenceCode,
          clientName,
          clientEmail,
          company,
          environment,
          agendaTitle,
          date,
          time,
          timezone,
          notes,
        }),
        text: ownerText,
      }),
      sendResendEmail({
        apiKey: config.apiKey,
        from: config.fromEmail,
        to: [clientEmail],
        replyTo: config.ownerEmail,
        subject: clientSubject,
        html: buildBookingClientHtml({
          referenceCode,
          clientName,
          agendaTitle,
          date,
          time,
          timezone,
          environment,
        }),
        text: clientText,
      }),
    ]);

    if (!ownerResult.ok) {
      console.warn('[notify-booking] Owner notification error:', ownerResult.errorMessage);
    }
    if (!clientResult.ok) {
      console.warn('[notify-booking] Client confirmation error:', clientResult.errorMessage);
    }

    res.status(200).json({
      ok: ownerResult.ok && clientResult.ok,
      ownerSent: ownerResult.ok,
      clientSent: clientResult.ok,
    });
  });

  app.post('/api/notify-inquiry', async (req: Request, res: Response) => {
    const rate = checkRateLimit(notifyRateBuckets, `inquiry:${getClientIp(req)}`, 10 * 60 * 1000, 6);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({ ok: false, error: 'Too many requests. Please wait before submitting again.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.status(400).json({ ok: false, error: 'Invalid request payload' });
      return;
    }

    const referenceCode = stripHeaderBreaks(cleanString(body.referenceCode, 40));
    const name = stripHeaderBreaks(cleanString(body.name, 120));
    const email = stripHeaderBreaks(cleanString(body.email, 180));
    const deployment = stripHeaderBreaks(cleanString(body.deployment, 80)) || 'Cloud';
    const scope = stripHeaderBreaks(cleanString(body.scope, 160));
    const message = cleanString(body.message, 3000);

    if (!INQUIRY_REF_REGEX.test(referenceCode) || !name || !isValidEmail(email) || message.length < 10) {
      res.status(400).json({ ok: false, error: 'Missing or invalid inquiry fields' });
      return;
    }

    if (isDuplicateReferenceCode(referenceCode)) {
      res.status(429).json({ ok: false, error: 'Notification already dispatched for this inquiry reference.' });
      return;
    }

    const config = getResendConfig();
    if (!config.isConfigured) {
      res.status(200).json({ ok: false, skipped: true });
      return;
    }

    const ownerSubject = `New Inquiry (${referenceCode}): ${name} — ${scope || deployment}`;
    const ownerText = [
      `New Project Inquiry (${referenceCode})`,
      `Name: ${name} (${email})`,
      `Deployment: ${deployment}`,
      `Scope: ${scope || 'Not specified'}`,
      `Message:\n${message}`,
    ].join('\n');

    const clientSubject = `Inquiry Received (${referenceCode}) — Isaac Adebayo`;
    const clientText = [
      `Hi ${name},`,
      '',
      `Thanks for reaching out. Your Atlassian inquiry (${scope || 'Technical Assessment'} — ${deployment}) was received under reference ${referenceCode}.`,
      '',
      'I personally review every message and will follow up shortly.',
    ].join('\n');

    const [ownerResult, clientResult] = await Promise.all([
      sendResendEmail({
        apiKey: config.apiKey,
        from: config.fromEmail,
        to: [config.ownerEmail],
        replyTo: email,
        subject: ownerSubject,
        html: buildInquiryOwnerHtml({
          referenceCode,
          name,
          email,
          deployment,
          scope,
          message,
        }),
        text: ownerText,
      }),
      sendResendEmail({
        apiKey: config.apiKey,
        from: config.fromEmail,
        to: [email],
        replyTo: config.ownerEmail,
        subject: clientSubject,
        html: buildInquiryClientHtml({
          referenceCode,
          name,
          deployment,
          scope,
        }),
        text: clientText,
      }),
    ]);

    if (!ownerResult.ok) {
      console.warn('[notify-inquiry] Owner notification error:', ownerResult.errorMessage);
    }
    if (!clientResult.ok) {
      console.warn('[notify-inquiry] Client confirmation error:', clientResult.errorMessage);
    }

    res.status(200).json({
      ok: ownerResult.ok && clientResult.ok,
      ownerSent: ownerResult.ok,
      clientSent: clientResult.ok,
    });
  });

  app.use('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ ok: false, error: 'API route not found' });
  });

  return app;
}
