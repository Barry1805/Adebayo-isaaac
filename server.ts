import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { DecodedIdToken } from 'firebase-admin/auth';
import * as OTPAuth from 'otpauth';
import QRCode from 'qrcode';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const DEFAULT_OWNER_EMAIL = 'moneyblaise120@gmail.com';
const DEFAULT_FROM_EMAIL = 'Isaac Adebayo <onboarding@resend.dev>';

const EMAIL_REGEX =
  /^[^\s@<>()[\]\\.,;:\s@"]+(?:\.[^\s@<>()[\]\\.,;:\s@"]+)*@(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/;
const BOOKING_REF_REGEX = /^DISC-[0-9]{6}$/;
const INQUIRY_REF_REGEX = /^IA-[0-9]{6}$/;
const DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const TIME_REGEX = /^[0-9]{1,2}:[0-9]{2}(\s?(AM|PM))?$/;
const TOTP_CODE_REGEX = /^[0-9]{6}$/;
const BASE32_REGEX = /^[A-Z2-7]+=*$/;
const ALLOWED_IDLE_TIMEOUTS = [5, 10, 15, 30, 60] as const;
const DEFAULT_IDLE_TIMEOUT_MINUTES = 15;

// ---------------------------------------------------------------------------
// Firebase Admin Auth Initialization (ID token verification only — needs no IAM)
// ---------------------------------------------------------------------------
function loadFirebaseProjectId(): string | null {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf8')) as { projectId?: string };
    const projectId = typeof raw.projectId === 'string' ? raw.projectId.trim() : '';
    if (!projectId || projectId === 'remixed-project-id') return null;
    return projectId;
  } catch {
    return null;
  }
}

const firebaseProjectId = loadFirebaseProjectId();
const firebaseAdminApp = firebaseProjectId
  ? getApps().length
    ? getApp()
    : initializeApp({ projectId: firebaseProjectId })
  : null;

// ---------------------------------------------------------------------------
// Persistent Encrypted Admin Security Storage (.data/admin-security.enc)
// ---------------------------------------------------------------------------
const DATA_DIR = path.resolve(__dirname, '.data');
const SECURITY_FILE = path.join(DATA_DIR, 'admin-security.enc');
const MASTER_KEY_FILE = path.join(DATA_DIR, '.server-master.key');

interface PersistedSecurityConfig {
  totpSecretBase32: string | null;
  idleTimeoutMinutes: number;
  updatedAt: string;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
}

function getServerMasterSecret(): Buffer {
  const envSecret = (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_TOTP_ENCRYPTION_KEY ||
    ''
  ).trim();
  if (envSecret.length >= 16) {
    return crypto.createHash('sha256').update(envSecret).digest();
  }

  ensureDataDir();
  if (fs.existsSync(MASTER_KEY_FILE)) {
    const existingHex = fs.readFileSync(MASTER_KEY_FILE, 'utf8').trim();
    if (/^[0-9a-f]{64}$/i.test(existingHex)) {
      return Buffer.from(existingHex, 'hex');
    }
  }

  const generated = crypto.randomBytes(32);
  fs.writeFileSync(MASTER_KEY_FILE, generated.toString('hex'), { mode: 0o600 });
  return generated;
}

const MASTER_SECRET_KEY = getServerMasterSecret();

function encryptJsonPayload(data: PersistedSecurityConfig): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', MASTER_SECRET_KEY, iv);
  const plaintext = Buffer.from(JSON.stringify(data), 'utf8');
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return JSON.stringify({
    v: 1,
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    data: encrypted.toString('base64'),
  });
}

function decryptJsonPayload(raw: string): PersistedSecurityConfig | null {
  try {
    const parsed = JSON.parse(raw) as { v?: number; iv?: string; tag?: string; data?: string };
    if (parsed.v !== 1 || !parsed.iv || !parsed.tag || !parsed.data) return null;
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      MASTER_SECRET_KEY,
      Buffer.from(parsed.iv, 'base64')
    );
    decipher.setAuthTag(Buffer.from(parsed.tag, 'base64'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(parsed.data, 'base64')),
      decipher.final(),
    ]);
    const obj = JSON.parse(decrypted.toString('utf8')) as Partial<PersistedSecurityConfig>;
    const timeout = ALLOWED_IDLE_TIMEOUTS.includes(
      Number(obj.idleTimeoutMinutes) as (typeof ALLOWED_IDLE_TIMEOUTS)[number]
    )
      ? Number(obj.idleTimeoutMinutes)
      : DEFAULT_IDLE_TIMEOUT_MINUTES;
    return {
      totpSecretBase32:
        typeof obj.totpSecretBase32 === 'string' && obj.totpSecretBase32.length >= 16
          ? obj.totpSecretBase32
          : null,
      idleTimeoutMinutes: timeout,
      updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function loadSecurityConfig(): PersistedSecurityConfig {
  ensureDataDir();
  if (fs.existsSync(SECURITY_FILE)) {
    const raw = fs.readFileSync(SECURITY_FILE, 'utf8');
    const decoded = decryptJsonPayload(raw);
    if (decoded) return decoded;
  }
  return {
    totpSecretBase32: null,
    idleTimeoutMinutes: DEFAULT_IDLE_TIMEOUT_MINUTES,
    updatedAt: new Date().toISOString(),
  };
}

function saveSecurityConfig(config: PersistedSecurityConfig): void {
  ensureDataDir();
  const payload = encryptJsonPayload({
    ...config,
    updatedAt: new Date().toISOString(),
  });
  const tmpFile = `${SECURITY_FILE}.tmp`;
  fs.writeFileSync(tmpFile, payload, { mode: 0o600 });
  fs.renameSync(tmpFile, SECURITY_FILE);
}

let persistedSecurityConfig: PersistedSecurityConfig = loadSecurityConfig();

function getActiveTotpSecret(): { secret: string | null; source: 'env' | 'enrolled' | 'unconfigured' } {
  const envSecret = (process.env.ADMIN_TOTP_SECRET || '')
    .trim()
    .replace(/\s+/g, '')
    .toUpperCase();
  if (envSecret.length >= 16 && BASE32_REGEX.test(envSecret)) {
    return { secret: envSecret, source: 'env' };
  }
  if (persistedSecurityConfig.totpSecretBase32) {
    return { secret: persistedSecurityConfig.totpSecretBase32, source: 'enrolled' };
  }
  return { secret: null, source: 'unconfigured' };
}

// ---------------------------------------------------------------------------
// Rate Limiting, Replay Guards & 2FA Session Store
// ---------------------------------------------------------------------------
interface RateWindowEntry {
  timestamps: number[];
}

const notifyRateBuckets = new Map<string, RateWindowEntry>();
const totpRateBuckets = new Map<string, RateWindowEntry>();
const sentRefCodes = new Map<string, number>();

interface PendingTotpEnrollment {
  uid: string;
  secretBase32: string;
  expiresAt: number;
}
const pendingEnrollments = new Map<string, PendingTotpEnrollment>();

interface TotpFailureState {
  failures: number;
  lockedUntil: number;
  lastFailureAt: number;
}
let totpFailureState: TotpFailureState = {
  failures: 0,
  lockedUntil: 0,
  lastFailureAt: 0,
};
let lastAcceptedTotpStep = 0;

interface AdminSession {
  sessionId: string;
  uid: string;
  email: string;
  issuedAt: number;
  lastActivityAt: number;
}
const adminSessions = new Map<string, AdminSession>();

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

  // Bound map size to prevent memory bloat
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

function getLockoutRemainingSeconds(): number {
  const now = Date.now();
  if (totpFailureState.lockedUntil > now) {
    return Math.ceil((totpFailureState.lockedUntil - now) / 1000);
  }
  return 0;
}

function recordTotpFailure(): number {
  const now = Date.now();
  if (now - totpFailureState.lastFailureAt > 15 * 60 * 1000) {
    totpFailureState.failures = 0;
  }
  totpFailureState.failures += 1;
  totpFailureState.lastFailureAt = now;
  if (totpFailureState.failures >= 5) {
    totpFailureState.lockedUntil = now + 15 * 60 * 1000;
  }
  return getLockoutRemainingSeconds();
}

function clearTotpFailures(): void {
  totpFailureState = { failures: 0, lockedUntil: 0, lastFailureAt: 0 };
}

function createTotpInstance(secretBase32: string, accountEmail: string): OTPAuth.TOTP {
  return new OTPAuth.TOTP({
    issuer: 'Isaac Adebayo Admin',
    label: accountEmail,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(secretBase32),
  });
}

function verifyTotpToken(secretBase32: string, rawCode: string, accountEmail: string): boolean {
  const cleanCode = rawCode.replace(/\s+/g, '');
  if (!TOTP_CODE_REGEX.test(cleanCode)) return false;

  const totp = createTotpInstance(secretBase32, accountEmail);
  const delta = totp.validate({ token: cleanCode, window: 1 });
  if (delta === null) return false;

  const currentStep = Math.floor(Date.now() / 1000 / 30) + delta;
  if (currentStep <= lastAcceptedTotpStep) {
    return false;
  }
  lastAcceptedTotpStep = currentStep;
  return true;
}

const revokedSessionIds = new Set<string>();

function signAdminSessionToken(session: AdminSession): string {
  const payloadB64 = Buffer.from(
    JSON.stringify({
      sid: session.sessionId,
      uid: session.uid,
      email: session.email,
      iat: session.issuedAt,
      act: session.lastActivityAt,
    }),
    'utf8'
  ).toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', MASTER_SECRET_KEY)
    .update(payloadB64)
    .digest('base64url');
  return `v1.${payloadB64}.${sigB64}`;
}

function verifySignedTokenPayload(
  token: string
): { sid: string; uid: string; email: string; iat: number; act: number } | null {
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') return null;
  const [, payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', MASTER_SECRET_KEY)
    .update(payloadB64)
    .digest();
  let providedSig: Buffer;
  try {
    providedSig = Buffer.from(sigB64, 'base64url');
  } catch {
    return null;
  }
  if (providedSig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(providedSig, expectedSig)) return null;

  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      sid?: string;
      uid?: string;
      email?: string;
      iat?: number;
      act?: number;
    };
    if (
      typeof decoded.sid !== 'string' ||
      typeof decoded.uid !== 'string' ||
      typeof decoded.email !== 'string' ||
      typeof decoded.iat !== 'number'
    ) {
      return null;
    }
    return {
      sid: decoded.sid,
      uid: decoded.uid,
      email: decoded.email,
      iat: decoded.iat,
      act: typeof decoded.act === 'number' ? decoded.act : decoded.iat,
    };
  } catch {
    return null;
  }
}

function createAdminSession(uid: string, email: string): { token: string; session: AdminSession } {
  const now = Date.now();
  const timeoutMs = persistedSecurityConfig.idleTimeoutMinutes * 60_000;
  for (const [sid, s] of adminSessions.entries()) {
    if (now - s.lastActivityAt > timeoutMs) {
      adminSessions.delete(sid);
    }
  }
  const session: AdminSession = {
    sessionId: crypto.randomBytes(24).toString('base64url'),
    uid,
    email,
    issuedAt: now,
    lastActivityAt: now,
  };
  adminSessions.set(session.sessionId, session);
  return { token: signAdminSessionToken(session), session };
}

function inspectAdminSession(
  token: string | undefined,
  uid: string,
  email: string,
  slideActivity: boolean
): { valid: boolean; expired: boolean; remainingSeconds: number; refreshedToken?: string } {
  if (!token) return { valid: false, expired: false, remainingSeconds: 0 };
  const payload = verifySignedTokenPayload(token);
  if (
    !payload ||
    revokedSessionIds.has(payload.sid) ||
    payload.uid !== uid ||
    payload.email.toLowerCase() !== email.toLowerCase()
  ) {
    return { valid: false, expired: false, remainingSeconds: 0 };
  }

  let session = adminSessions.get(payload.sid);
  if (!session) {
    session = {
      sessionId: payload.sid,
      uid: payload.uid,
      email: payload.email,
      issuedAt: payload.iat,
      lastActivityAt: payload.act,
    };
    adminSessions.set(payload.sid, session);
  }
  if (session.uid !== uid) {
    return { valid: false, expired: false, remainingSeconds: 0 };
  }

  const now = Date.now();
  const timeoutMs = persistedSecurityConfig.idleTimeoutMinutes * 60_000;
  const elapsed = now - session.lastActivityAt;
  if (elapsed > timeoutMs) {
    adminSessions.delete(payload.sid);
    revokedSessionIds.add(payload.sid);
    return { valid: false, expired: true, remainingSeconds: 0 };
  }

  let refreshedToken: string | undefined;
  if (slideActivity) {
    session.lastActivityAt = now;
    refreshedToken = signAdminSessionToken(session);
  }
  const remainingSeconds = Math.max(
    1,
    Math.ceil((timeoutMs - (slideActivity ? 0 : elapsed)) / 1000)
  );
  return { valid: true, expired: false, remainingSeconds, refreshedToken };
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

function requireTwoFactorSession(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const identity = req.adminIdentity;
  if (!identity || !identity.email) {
    res.status(401).json({ ok: false, error: 'Unauthorized' });
    return;
  }
  const twoFactorHeader = String(req.headers['x-admin-2fa-token'] || '').trim();
  const status = inspectAdminSession(twoFactorHeader, identity.uid, identity.email, true);
  if (!status.valid) {
    res.status(401).json({
      ok: false,
      code: status.expired ? 'SESSION_TIMEOUT' : 'TWO_FACTOR_REQUIRED',
      error: status.expired
        ? 'Admin session timed out due to inactivity.'
        : 'Google Authenticator verification required.',
    });
    return;
  }
  next();
}

// ---------------------------------------------------------------------------
// Server Bootstrap
// ---------------------------------------------------------------------------
async function startServer() {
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

  // -------------------------------------------------------------------------
  // Admin 2FA (Google Authenticator / TOTP) & Timeout Endpoints
  // -------------------------------------------------------------------------
  app.get(
    '/api/admin/auth/status',
    requireAdminFirebaseToken,
    (req: AuthenticatedRequest, res: Response) => {
      const identity = req.adminIdentity!;
      const activeTotp = getActiveTotpSecret();
      const twoFactorToken = String(req.headers['x-admin-2fa-token'] || '').trim();
      const isPassive = req.query.passive === '1';
      const sessionCheck = inspectAdminSession(
        twoFactorToken,
        identity.uid,
        identity.email!,
        !isPassive
      );
      const { isConfigured: notificationsConfigured } = getResendConfig();

      res.json({
        ok: true,
        totpConfigured: activeTotp.secret !== null,
        totpSource: activeTotp.source,
        twoFactorVerified: sessionCheck.valid,
        sessionTimedOut: sessionCheck.expired,
        idleTimeoutMinutes: persistedSecurityConfig.idleTimeoutMinutes,
        remainingSeconds: sessionCheck.remainingSeconds,
        lockoutRemainingSeconds: getLockoutRemainingSeconds(),
        notificationsConfigured,
      });
    }
  );

  app.post(
    '/api/admin/auth/totp/setup',
    requireAdminFirebaseToken,
    async (req: AuthenticatedRequest, res: Response) => {
      const identity = req.adminIdentity!;
      const activeTotp = getActiveTotpSecret();
      if (activeTotp.secret) {
        res.status(409).json({
          ok: false,
          error: 'Google Authenticator is already configured for this admin account.',
        });
        return;
      }

      const rate = checkRateLimit(totpRateBuckets, `setup:${getClientIp(req)}`, 10 * 60 * 1000, 10);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        res.status(429).json({ ok: false, error: 'Too many setup requests. Try again shortly.' });
        return;
      }

      const secret = new OTPAuth.Secret({ size: 20 });
      const totp = createTotpInstance(secret.base32, identity.email!);
      const otpauthUri = totp.toString();
      const qrDataUrl = await QRCode.toDataURL(otpauthUri, {
        width: 220,
        margin: 1,
        errorCorrectionLevel: 'M',
      });

      pendingEnrollments.set(identity.uid, {
        uid: identity.uid,
        secretBase32: secret.base32,
        expiresAt: Date.now() + 10 * 60 * 1000,
      });

      res.json({
        ok: true,
        qrDataUrl,
        manualKey: secret.base32,
        issuer: 'Isaac Adebayo Admin',
        account: identity.email,
      });
    }
  );

  app.post(
    '/api/admin/auth/totp/confirm-setup',
    requireAdminFirebaseToken,
    (req: AuthenticatedRequest, res: Response) => {
      const identity = req.adminIdentity!;
      const lockout = getLockoutRemainingSeconds();
      if (lockout > 0) {
        res.status(429).json({
          ok: false,
          lockoutRemainingSeconds: lockout,
          error: `Too many failed codes. Locked for ${Math.ceil(lockout / 60)} minute(s).`,
        });
        return;
      }

      const rate = checkRateLimit(totpRateBuckets, `confirm:${getClientIp(req)}`, 10 * 60 * 1000, 12);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        res.status(429).json({ ok: false, error: 'Too many verification attempts. Please wait.' });
        return;
      }

      const activeTotp = getActiveTotpSecret();
      if (activeTotp.secret) {
        res.status(409).json({ ok: false, error: 'Google Authenticator is already enrolled.' });
        return;
      }

      const pending = pendingEnrollments.get(identity.uid);
      if (!pending || pending.expiresAt < Date.now()) {
        pendingEnrollments.delete(identity.uid);
        res.status(400).json({
          ok: false,
          error: 'Setup session expired. Generate a fresh QR code and retry.',
        });
        return;
      }

      const code = cleanString((req.body as Record<string, unknown> | undefined)?.code, 12);
      if (!verifyTotpToken(pending.secretBase32, code, identity.email!)) {
        const remainingLock = recordTotpFailure();
        res.status(400).json({
          ok: false,
          lockoutRemainingSeconds: remainingLock,
          error:
            remainingLock > 0
              ? 'Too many incorrect codes. Verification temporarily locked.'
              : 'Invalid 6-digit Google Authenticator code. Ensure device time is synced.',
        });
        return;
      }

      clearTotpFailures();
      pendingEnrollments.delete(identity.uid);
      persistedSecurityConfig = {
        ...persistedSecurityConfig,
        totpSecretBase32: pending.secretBase32,
        updatedAt: new Date().toISOString(),
      };
      saveSecurityConfig(persistedSecurityConfig);

      const { token } = createAdminSession(identity.uid, identity.email!);
      res.json({
        ok: true,
        twoFactorToken: token,
        idleTimeoutMinutes: persistedSecurityConfig.idleTimeoutMinutes,
        remainingSeconds: persistedSecurityConfig.idleTimeoutMinutes * 60,
      });
    }
  );

  app.post(
    '/api/admin/auth/totp/verify',
    requireAdminFirebaseToken,
    (req: AuthenticatedRequest, res: Response) => {
      const identity = req.adminIdentity!;
      const lockout = getLockoutRemainingSeconds();
      if (lockout > 0) {
        res.status(429).json({
          ok: false,
          lockoutRemainingSeconds: lockout,
          error: `Too many failed attempts. Try again in ${Math.ceil(lockout / 60)} minute(s).`,
        });
        return;
      }

      const rate = checkRateLimit(totpRateBuckets, `verify:${getClientIp(req)}`, 10 * 60 * 1000, 12);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        res.status(429).json({ ok: false, error: 'Rate limit exceeded. Wait briefly before retrying.' });
        return;
      }

      const activeTotp = getActiveTotpSecret();
      if (!activeTotp.secret) {
        res.status(400).json({ ok: false, error: 'Google Authenticator is not enrolled yet.' });
        return;
      }

      const code = cleanString((req.body as Record<string, unknown> | undefined)?.code, 12);
      if (!verifyTotpToken(activeTotp.secret, code, identity.email!)) {
        const remainingLock = recordTotpFailure();
        res.status(401).json({
          ok: false,
          lockoutRemainingSeconds: remainingLock,
          error:
            remainingLock > 0
              ? 'Too many incorrect codes. Verification temporarily locked for 15 minutes.'
              : 'Invalid or already-used 6-digit code. Wait for the next code in Google Authenticator.',
        });
        return;
      }

      clearTotpFailures();
      const { token } = createAdminSession(identity.uid, identity.email!);
      res.json({
        ok: true,
        twoFactorToken: token,
        idleTimeoutMinutes: persistedSecurityConfig.idleTimeoutMinutes,
        remainingSeconds: persistedSecurityConfig.idleTimeoutMinutes * 60,
      });
    }
  );

  app.post(
    '/api/admin/auth/heartbeat',
    requireAdminFirebaseToken,
    requireTwoFactorSession,
    (req: AuthenticatedRequest, res: Response) => {
      const identity = req.adminIdentity!;
      const twoFactorToken = String(req.headers['x-admin-2fa-token'] || '').trim();
      const check = inspectAdminSession(twoFactorToken, identity.uid, identity.email!, true);
      res.json({
        ok: true,
        twoFactorToken: check.refreshedToken,
        idleTimeoutMinutes: persistedSecurityConfig.idleTimeoutMinutes,
        remainingSeconds: check.remainingSeconds,
      });
    }
  );

  app.post(
    '/api/admin/auth/logout',
    requireAdminFirebaseToken,
    (req: AuthenticatedRequest, res: Response) => {
      const identity = req.adminIdentity!;
      const twoFactorToken = String(req.headers['x-admin-2fa-token'] || '').trim();
      if (twoFactorToken) {
        const payload = verifySignedTokenPayload(twoFactorToken);
        if (payload && payload.uid === identity.uid) {
          adminSessions.delete(payload.sid);
          revokedSessionIds.add(payload.sid);
        }
      }
      pendingEnrollments.delete(identity.uid);
      res.json({ ok: true });
    }
  );

  app.put(
    '/api/admin/settings/security',
    requireAdminFirebaseToken,
    requireTwoFactorSession,
    (req: AuthenticatedRequest, res: Response) => {
      const identity = req.adminIdentity!;
      const body = (req.body || {}) as Record<string, unknown>;

      if (body.action === 'reset-totp') {
        const activeTotp = getActiveTotpSecret();
        if (activeTotp.source === 'env') {
          res.status(409).json({
            ok: false,
            error: 'TOTP secret is locked via server environment variable (ADMIN_TOTP_SECRET).',
          });
          return;
        }
        if (!activeTotp.secret) {
          res.status(400).json({ ok: false, error: 'Google Authenticator is not currently enrolled.' });
          return;
        }
        const currentCode = cleanString(body.currentCode, 12);
        if (!verifyTotpToken(activeTotp.secret, currentCode, identity.email!)) {
          res.status(401).json({
            ok: false,
            error: 'Current 6-digit Google Authenticator code is invalid.',
          });
          return;
        }

        persistedSecurityConfig = {
          ...persistedSecurityConfig,
          totpSecretBase32: null,
          updatedAt: new Date().toISOString(),
        };
        saveSecurityConfig(persistedSecurityConfig);
        // Revoke all active 2FA sessions so re-enrollment takes effect immediately
        adminSessions.clear();
        res.json({ ok: true, totpReset: true });
        return;
      }

      const nextTimeout = Number(body.idleTimeoutMinutes);
      if (
        !ALLOWED_IDLE_TIMEOUTS.includes(nextTimeout as (typeof ALLOWED_IDLE_TIMEOUTS)[number])
      ) {
        res.status(400).json({
          ok: false,
          error: `Inactivity timeout must be one of: ${ALLOWED_IDLE_TIMEOUTS.join(', ')} minutes.`,
        });
        return;
      }

      persistedSecurityConfig = {
        ...persistedSecurityConfig,
        idleTimeoutMinutes: nextTimeout,
        updatedAt: new Date().toISOString(),
      };
      saveSecurityConfig(persistedSecurityConfig);

      const twoFactorToken = String(req.headers['x-admin-2fa-token'] || '').trim();
      const check = inspectAdminSession(twoFactorToken, identity.uid, identity.email!, true);

      res.json({
        ok: true,
        idleTimeoutMinutes: persistedSecurityConfig.idleTimeoutMinutes,
        remainingSeconds: check.remainingSeconds,
      });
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

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexPath = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
