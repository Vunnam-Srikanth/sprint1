'use strict';

/**
 * User registration endpoint.
 *
 *   POST /api/users/register
 *
 * Body (JSON):
 *   {
 *     "name": "string",
 *     "email": "string",
 *     "password": "string (>= 8 chars)",
 *     "panCardNumber": "ABCDE1234F",
 *     "bankAccountNumber": 1234567890,
 *     "ifscCode": "SBIN0001234",
 *     "bankingPartner": "string"
 *   }
 *
 * Responses:
 *   201 { "success": true, "message": "User registered successfully" }
 *   400 { "success": false, "message": "...", "details": { ... } }  (validation)
 *   409 { "success": false, "message": "..." }                       (duplicate)
 *   500 { "success": false, "message": "..." }                      (server error)
 */

const express = require('express');
const crypto = require('crypto');

const { createUserRepository } = require('./repository');

const router = express.Router();

const repository = createUserRepository(process.env.USERS_DB_PATH);

const BANKING_PARTNERS = [
  'State Bank of India',
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Punjab National Bank',
  'Canara Bank',
  'Union Bank of India',
  'Bank of Baroda',
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const IFSC_RE = /^[A-Za-z]{4}0[0-9]{6}$/;
const ACCOUNT_RE = /^[0-9]{9,18}$/;

function sendError(res, status, message, details) {
  const body = { success: false, message };
  if (details && Object.keys(details).length) {
    body.details = details;
  }
  return res.status(status).json(body);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

router.post('/register', (req, res) => {
  const body = req.body || {};

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const panCardNumber =
    typeof body.panCardNumber === 'string' ? body.panCardNumber.trim().toUpperCase() : '';
  const bankingPartner =
    typeof body.bankingPartner === 'string' ? body.bankingPartner.trim() : '';
  const ifscCode = typeof body.ifscCode === 'string' ? body.ifscCode.trim().toUpperCase() : '';

  // bankAccountNumber may arrive as a string from a form, or a number from JSON.
  let bankAccountNumber = body.bankAccountNumber;
  if (typeof bankAccountNumber !== 'number') {
    bankAccountNumber = String(bankAccountNumber == null ? '' : bankAccountNumber).trim();
  }

  const errors = {};
  if (name.length < 2) {
    errors.name = 'Full name is required (minimum 2 characters).';
  }
  if (!EMAIL_RE.test(email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }
  if (!PAN_RE.test(panCardNumber)) {
    errors.panCardNumber = 'Invalid PAN number. Use the format ABCDE1234F.';
  }
  if (typeof bankAccountNumber === 'string' && !ACCOUNT_RE.test(bankAccountNumber)) {
    errors.bankAccountNumber = 'Invalid bank account number. It must be 9-18 digits.';
  }
  if (!IFSC_RE.test(ifscCode)) {
    errors.ifscCode = 'Invalid IFSC code. Use the format SBIN0001234.';
  }
  if (!bankingPartner || !BANKING_PARTNERS.includes(bankingPartner)) {
    errors.bankingPartner = 'Please select a valid banking partner.';
  }

  if (Object.keys(errors).length) {
    return sendError(
      res,
      400,
      'Validation failed. Please review the highlighted fields.',
      errors
    );
  }

  // Normalise the account number to a numeric Long-style value.
  const accountNumber = Number(bankAccountNumber);

  try {
    // Duplicate checks (uniqueness constraints on the "users table").
    if (repository.findByEmail(email)) {
      return sendError(res, 409, 'An account with this email already exists.');
    }
    if (repository.findByPan(panCardNumber)) {
      return sendError(res, 409, 'This PAN number is already registered.');
    }
    if (repository.findByBankAccount(accountNumber)) {
      return sendError(res, 409, 'This bank account number is already registered.');
    }

    const record = repository.insert({
      name,
      email,
      passwordHash: hashPassword(password),
      panCardNumber,
      bankAccountNumber: accountNumber,
      ifscCode,
      bankingPartner,
    });

    console.log(`[PayPilot] Registered user #${record.id} (${email})`);

    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
    });
  } catch (err) {
    console.error('[PayPilot] Registration failed:', err && err.message);
    return sendError(res, 500, 'Registration failed due to a server error. Please try again.');
  }
});

module.exports = router;
module.exports.BANKING_PARTNERS = BANKING_PARTNERS;
