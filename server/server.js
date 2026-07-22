'use strict';

/**
 * PayPilot OTP email backend.
 *
 * Exposes a tiny REST API used by the Angular app's password-reset flow:
 *   POST /api/otp/send    { email }            -> generates + emails an OTP
 *   POST /api/otp/verify  { email, otp }       -> verifies an OTP
 *   GET  /api/health                            -> readiness probe
 *
 * OTPs are kept in memory with a short TTL. For a single-instance demo this is
 * fine; use a shared store (e.g. Redis) if you run multiple instances.
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

const usersRouter = require('./users');

const app = express();
app.use(express.json());

const PORT = parseInt(process.env.PORT, 10) || 3000;
const OTP_TTL_SECONDS = parseInt(process.env.OTP_TTL_SECONDS, 10) || 30;

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:4200')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['*'],
    credentials: true,
  })
);

// ---------------------------------------------------------------------------
// Email transport
// ---------------------------------------------------------------------------
const smtpPlaceholder = (v) => {
  if (!v) return true;
  const s = String(v);
  return (
    s.includes('REPLACE_WITH') ||
    /your-|example\.com|localhost|127\.0\.0\.1|0\.0\.0\.0/i.test(s)
  );
};
const smtpConfigured = !!(
  process.env.SMTP_HOST &&
  process.env.SMTP_USER &&
  process.env.SMTP_PASS &&
  !smtpPlaceholder(process.env.SMTP_HOST) &&
  !smtpPlaceholder(process.env.SMTP_USER) &&
  !smtpPlaceholder(process.env.SMTP_PASS)
);

let transporter = null;
if (smtpConfigured) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT, 10) || 465,
    secure: String(process.env.SMTP_SECURE || 'true') === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  transporter.verify((err) => {
    if (err) {
      console.error('[PayPilot] SMTP verification failed:', err.message);
    } else {
      console.log('[PayPilot] SMTP transport is ready.');
    }
  });
} else {
  console.warn(
    '[PayPilot] SMTP is not configured. OTPs will be logged to the console ' +
      'instead of emailed. Copy .env.example to .env and fill in your SMTP details.'
  );
}

// ---------------------------------------------------------------------------
// In-memory OTP store: email -> { otp, expiresAt, attempts }
// ---------------------------------------------------------------------------
const otpStore = new Map();

function generateOtp() {
  // 6-digit numeric, cryptographically random (Node 10 compatible).
  const n = crypto.randomBytes(4).readUInt32BE(0) % 1000000;
  return String(n).padStart(6, '0');
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

// Periodically purge expired entries.
setInterval(() => {
  const now = Date.now();
  for (const [email, rec] of otpStore.entries()) {
    if (rec.expiresAt <= now) {
      otpStore.delete(email);
    }
  }
}, 60 * 1000).unref();

function buildEmail(email, otp) {
  const text =
    `Your PayPilot password reset code is ${otp}.\n\n` +
    `It is valid for ${OTP_TTL_SECONDS} seconds. If you did not request this, ignore this email.`;

  const html =
    `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto">` +
    `<h2 style="color:#0f172a">PayPilot Password Reset</h2>` +
    `<p>Use the following one-time password to reset your account password:</p>` +
    `<div style="font-size:32px;font-weight:800;letter-spacing:6px;color:#21c998;` +
    `background:#f1f5f9;padding:16px;text-align:center;border-radius:12px">${otp}</div>` +
    `<p style="color:#64748b">This code is valid for <strong>${OTP_TTL_SECONDS} seconds</strong>.</p>` +
    `<p style="color:#94a3b8;font-size:12px">If you did not request this, you can safely ignore this email.</p>` +
    `</div>`;

  return {
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to: email,
    subject: 'Your PayPilot password reset code',
    text,
    html,
  };
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

// User registration (saves into the "users table").
app.use('/api/users', usersRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', smtpConfigured, otpTtlSeconds: OTP_TTL_SECONDS });
});

app.post('/api/otp/send', async (req, res) => {
  const email = normalizeEmail(req.body && req.body.email);
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: 'A valid email address is required.' });
  }

  const otp = generateOtp();
  otpStore.set(email, {
    otp,
    expiresAt: Date.now() + OTP_TTL_SECONDS * 1000,
    attempts: 0,
  });

  if (!transporter) {
    // Dev fallback: no SMTP configured, log and return the OTP.
    console.log(`[PayPilot] (dev) OTP for ${email}: ${otp}`);
    return res.json({
      delivered: false,
      devMode: true,
      devOtp: otp,
      validitySeconds: OTP_TTL_SECONDS,
    });
  }

  try {
    await transporter.sendMail(buildEmail(email, otp));
    return res.json({ delivered: true, validitySeconds: OTP_TTL_SECONDS });
  } catch (err) {
    console.error('[PayPilot] Failed to send OTP email:', err.message);
    return res
      .status(502)
      .json({ message: 'Failed to send the OTP email. Please try again later.' });
  }
});

app.post('/api/otp/verify', (req, res) => {
  const email = normalizeEmail(req.body && req.body.email);
  const otp = String((req.body && req.body.otp) || '').trim();

  const record = otpStore.get(email);
  if (!record) {
    return res
      .status(400)
      .json({ message: 'No active OTP found. Please request a new one.' });
  }
  if (Date.now() > record.expiresAt) {
    otpStore.delete(email);
    return res.status(400).json({ message: 'This OTP has expired. Please request a new one.' });
  }
  if (record.attempts >= 5) {
    otpStore.delete(email);
    return res
      .status(429)
      .json({ message: 'Too many attempts. Please request a new OTP.' });
  }
  if (record.otp !== otp) {
    record.attempts += 1;
    return res.status(400).json({ message: 'The OTP you entered is incorrect.' });
  }

  // Success: OTP is single-use.
  otpStore.delete(email);
  return res.json({ verified: true });
});

// JSON 404 fallback so the client never receives a raw HTML error page.
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Cannot ${req.method} ${req.path}`,
  });
});

app.listen(PORT, () => {
  console.log(`[PayPilot] OTP server listening on http://localhost:${PORT}`);
});
