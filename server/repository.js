'use strict';

/**
 * Persistence layer for registered users (the "users table").
 *
 * This is a dependency-free, file-backed JSON store so the backend can run
 * with no external database. For production, swap `createUserRepository` for a
 * real data-access implementation (e.g. PostgreSQL/MySQL via an ORM) that
 * exposes the same `findByEmail` / `findByPan` / `findByBankAccount` /
 * `insert` methods.
 *
 * File layout (one row per user):
 *   [{
 *     "id": 1,
 *     "name": "...",
 *     "email": "...",
 *     "passwordHash": "salt:hash",
 *     "panCardNumber": "...",
 *     "bankAccountNumber": 1234567890,
 *     "ifscCode": "...",
 *     "bankingPartner": "...",
 *     "createdAt": "ISO-date"
 *   }]
 */

const fs = require('fs');
const path = require('path');

const DEFAULT_DB_PATH = path.join(__dirname, 'data', 'users.json');

function createUserRepository(dbPath) {
  const filePath = dbPath || DEFAULT_DB_PATH;

  function ensureStore() {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, '[]', 'utf8');
    }
  }

  function readAll() {
    ensureStore();
    try {
      const raw = fs.readFileSync(filePath, 'utf8').trim();
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      console.error('[PayPilot] Failed to read users store:', err.message);
      return [];
    }
  }

  function writeAll(users) {
    ensureStore();
    fs.writeFileSync(filePath, JSON.stringify(users, null, 2), 'utf8');
  }

  function findByEmail(email) {
    const normalized = String(email || '').trim().toLowerCase();
    if (!normalized) {
      return null;
    }
    return readAll().find((u) => (u.email || '').toLowerCase() === normalized) || null;
  }

  function findByPan(pan) {
    const normalized = String(pan || '').trim().toUpperCase();
    if (!normalized) {
      return null;
    }
    return readAll().find((u) => (u.panCardNumber || '').toUpperCase() === normalized) || null;
  }

  function findByBankAccount(account) {
    const normalized = String(account || '').trim();
    if (!normalized) {
      return null;
    }
    return (
      readAll().find((u) => String(u.bankAccountNumber) === normalized) || null
    );
  }

  function insert(user) {
    const users = readAll();
    const nextId = users.reduce((max, u) => Math.max(max, u.id || 0), 0) + 1;
    const record = { id: nextId, createdAt: new Date().toISOString(), ...user };
    users.push(record);
    writeAll(users);
    return record;
  }

  return { findByEmail, findByPan, findByBankAccount, insert };
}

module.exports = { createUserRepository, DEFAULT_DB_PATH };
