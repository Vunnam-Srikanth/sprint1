import { Injectable } from '@angular/core';

import {
  Bill,
  BillCategory,
  BillPayload,
  BillStatus,
} from '../models/bill.model';

/**
 * Raw row parsed from a transaction CSV file. All fields are strings as they
 * appear in the file; coercion happens during {@link normalizeRow}.
 */
export interface RawTransactionRow {
  ID?: string;
  Name?: string;
  Payee?: string;
  Category?: string;
  Amount?: string;
  'Due Date'?: string;
  Status?: string;
}

/**
 * A single transaction after normalization and validation.
 *
 * - `valid` rows carry a {@link BillPayload} ready to be persisted.
 * - `invalid` rows carry a list of human-readable problems to surface in the UI.
 */
/**
 * A bill payload prepared for import. It is a {@link BillPayload} plus the
 * original CSV identifier (`importId`) used for idempotent upserts.
 */
export type ImportBillPayload = Omit<BillPayload, 'userId'> & { importId?: string };

/**
 * A single transaction after normalization and validation.
 *
 * - `valid` rows carry a {@link ImportBillPayload} ready to be persisted.
 * - `invalid` rows carry a list of human-readable problems to surface in the UI.
 */
export interface ParsedTransaction {
  line: number;
  raw: RawTransactionRow;
  valid: boolean;
  errors: string[];
  payload?: ImportBillPayload;
  /** Normalised values for preview rendering. */
  preview: {
    id: string;
    name: string;
    payee: string;
    category: string;
    amount: string;
    dueDate: string;
    status: string;
  };
}

/**
 * Result of parsing/validating a CSV file before any records are written.
 */
export interface TransactionImportPreview {
  total: number;
  valid: ParsedTransaction[];
  invalid: ParsedTransaction[];
  /** Distinct normalized IDs that already exist for the current user. */
  duplicateIds: string[];
  headers: string[];
}

/**
 * Enterprise-grade transaction CSV importer.
 *
 * Responsibilities:
 *  - Robust RFC-4180-style parsing (quoted fields, embedded commas, CRLF).
 *  - Header normalisation so "Due Date", "due_date", "DUE DATE" all map.
 *  - Value coercion/validation against the {@link Bill} domain model.
 *  - Duplicate detection against already-persisted records.
 *
 * Parsing is intentionally synchronous and dependency-free; batch persistence
 * is delegated to the caller (typically {@link BillService}).
 */
@Injectable({ providedIn: 'root' })
export class TransactionImportService {
  private static readonly HEADER_ALIASES: Record<string, keyof RawTransactionRow> = {
    id: 'ID',
    name: 'Name',
    bill: 'Name',
    description: 'Name',
    payee: 'Payee',
    recipient: 'Payee',
    vendor: 'Payee',
    category: 'Category',
    type: 'Category',
    amount: 'Amount',
    'due date': 'Due Date',
    duedate: 'Due Date',
    due: 'Due Date',
    'due on': 'Due Date',
    status: 'Status',
    state: 'Status',
  };

  /**
   * Parses CSV text into a structured preview with validation results.
   * @param csv raw file contents
   * @param existingIds bill IDs already owned by the current user
   */
  preview(csv: string, existingIds: Set<string>): TransactionImportPreview {
    const { headers, rows } = this.parse(csv);
    const mapped = this.mapHeaders(headers);

    const hasRequired = mapped.ID && mapped.Name && mapped.Payee && mapped.Category && mapped.Amount && mapped['Due Date'] && mapped.Status;

    const valid: ParsedTransaction[] = [];
    const invalid: ParsedTransaction[] = [];
    const duplicateIds = new Set<string>();

    if (!hasRequired) {
      // Header mismatch: mark every row invalid with a single clear message.
      rows.forEach((raw, i) => {
        invalid.push(this.invalidRow(i + 2, raw, ['Unexpected headers. Expected columns: ID, Name, Payee, Category, Amount, Due Date, Status.']));
      });
      return { total: rows.length, valid, invalid, duplicateIds: [], headers };
    }

    rows.forEach((raw, i) => {
      const parsed = this.normalizeRow(raw, mapped, existingIds, i + 2);
      if (parsed.valid) {
        valid.push(parsed);
        if (parsed.payload && parsed.payload.importId && existingIds.has(parsed.payload.importId)) {
          duplicateIds.add(parsed.payload.importId);
        }
      } else {
        invalid.push(parsed);
      }
    });

    return {
      total: rows.length,
      valid,
      invalid,
      duplicateIds: [...duplicateIds],
      headers,
    };
  }

  /**
   * Splits rows into a list of {@link ImportBillPayload} and a list of rejected rows.
   */
  toPayloads(preview: TransactionImportPreview, options: { skipDuplicates: boolean }): {
    payloads: ImportBillPayload[];
    skipped: ParsedTransaction[];
  } {
    const payloads: ImportBillPayload[] = [];
    const skipped: ParsedTransaction[] = [];

    for (const row of preview.valid) {
      if (!row.payload) {
        continue;
      }
      if (options.skipDuplicates && preview.duplicateIds.includes(row.payload.importId || '')) {
        skipped.push(row);
        continue;
      }
      payloads.push(row.payload);
    }

    return { payloads, skipped };
  }

  // -------------------------------------------------------------------------
  // Internal parsing helpers
  // -------------------------------------------------------------------------

  /** RFC-4180-ish parser supporting quoted fields and escaped quotes. */
  private parse(text: string): { headers: string[]; rows: RawTransactionRow[] } {
    const lines = this.splitLines(text);
    if (lines.length === 0) {
      return { headers: [], rows: [] };
    }

    const headerCells = this.parseLine(lines[0]);
    const headers = headerCells.map((h) => h.trim());

    const rows: RawTransactionRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (line.trim().length === 0) {
        continue; // skip blank lines
      }
      const cells = this.parseLine(line);
      const row: RawTransactionRow = {};
      headers.forEach((header, idx) => {
        row[header as keyof RawTransactionRow] = (cells[idx] || '').trim();
      });
      rows.push(row);
    }

    return { headers, rows };
  }

  private splitLines(text: string): string[] {
    // Normalise CRLF -> LF, then split. Keep partial trailing line handling simple.
    const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    return normalized.split('\n');
  }

  private parseLine(line: string): string[] {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (inQuotes) {
        if (char === '"') {
          if (line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          current += char;
        }
      } else if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        cells.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    cells.push(current);
    return cells;
  }

  private mapHeaders(headers: string[]): Record<string, keyof RawTransactionRow> {
    const mapped: Record<string, keyof RawTransactionRow> = {};
    for (const header of headers) {
      const key = this.normalizeHeader(header);
      const target = TransactionImportService.HEADER_ALIASES[key];
      if (target) {
        mapped[header] = target;
      }
    }
    return mapped;
  }

  private normalizeHeader(header: string): string {
    return header.trim().toLowerCase().replace(/\s+/g, ' ');
  }

  private normalizeRow(
    raw: RawTransactionRow,
    mapped: Record<string, keyof RawTransactionRow>,
    existingIds: Set<string>,
    line: number,
  ): ParsedTransaction {
    const get = (field: keyof RawTransactionRow): string =>
      (mapped[field] ? (raw[mapped[field]] || '').toString() : '').trim();

    const id = get('ID');
    const name = get('Name');
    const payee = get('Payee');
    const categoryRaw = get('Category');
    const amountRaw = get('Amount');
    const dueDate = get('Due Date');
    const statusRaw = get('Status');

    const errors: string[] = [];

    if (!id) {
      errors.push('ID is required.');
    } else if (!/^[A-Za-z0-9_-]{2,64}$/.test(id)) {
      errors.push('ID must be 2-64 chars of letters, numbers, _ or -.');
    }

    if (!name) {
      errors.push('Name is required.');
    } else if (name.length > 120) {
      errors.push('Name must be 120 characters or fewer.');
    }

    if (!payee) {
      errors.push('Payee is required.');
    } else if (payee.length > 120) {
      errors.push('Payee must be 120 characters or fewer.');
    }

    const category = this.coerceCategory(categoryRaw, errors);
    const amount = this.coerceAmount(amountRaw, errors);
    const status = this.coerceStatus(statusRaw, errors);
    const normalizedDue = this.coerceDate(dueDate, errors);

    const preview = {
      id,
      name,
      payee,
      category: category || categoryRaw,
      amount: amountRaw,
      dueDate: normalizedDue || dueDate,
      status: status || statusRaw,
    };

    if (errors.length > 0) {
      return { line, raw, valid: false, errors, preview };
    }

    const payload: ImportBillPayload = {
      name,
      payee,
      category: category as BillCategory,
      amount: amount as number,
      dueDate: normalizedDue as string,
      status: status as BillStatus,
      importId: id,
    };

    return { line, raw, valid: true, errors: [], payload, preview };
  }

  private coerceCategory(raw: string, errors: string[]): BillCategory | null {
    if (!raw) {
      errors.push('Category is required.');
      return null;
    }
    const key = raw.trim().toUpperCase().replace(/[\s-]+/g, '_');
    const known = Object.values(BillCategory) as string[];
    if (known.includes(key)) {
      return key as BillCategory;
    }
    errors.push(`Unknown category "${raw}". Allowed: ${known.join(', ')}.`);
    return null;
  }

  private coerceStatus(raw: string, errors: string[]): BillStatus | null {
    if (!raw) {
      errors.push('Status is required.');
      return null;
    }
    const key = raw.trim().toUpperCase();
    const known = Object.values(BillStatus) as string[];
    if (known.includes(key)) {
      return key as BillStatus;
    }
    errors.push(`Unknown status "${raw}". Allowed: ${known.join(', ')}.`);
    return null;
  }

  private coerceAmount(raw: string, errors: string[]): number | null {
    if (!raw) {
      errors.push('Amount is required.');
      return null;
    }
    const cleaned = raw.replace(/[,\s]/g, '').replace(/^[₹$€£]/, '');
    const value = Number(cleaned);
    if (!Number.isFinite(value)) {
      errors.push(`Amount "${raw}" is not a number.`);
      return null;
    }
    if (value < 0.01) {
      errors.push('Amount must be greater than 0.');
      return null;
    }
    if (value > 1_000_000_000) {
      errors.push('Amount exceeds the 1,000,000,000 limit.');
      return null;
    }
    return value;
  }

  private coerceDate(raw: string, errors: string[]): string | null {
    if (!raw) {
      errors.push('Due Date is required.');
      return null;
    }
    // Accept yyyy-MM-dd (ISO) directly.
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      const d = new Date(raw);
      if (!isNaN(d.getTime())) {
        return raw;
      }
    }
    const d = new Date(raw);
    if (isNaN(d.getTime())) {
      errors.push(`Due Date "${raw}" is not a valid date (expected yyyy-MM-dd).`);
      return null;
    }
    return d.toISOString().slice(0, 10);
  }

  private invalidRow(line: number, raw: RawTransactionRow, errors: string[]): ParsedTransaction {
    return {
      line,
      raw,
      valid: false,
      errors,
      preview: {
        id: raw.ID || '',
        name: raw.Name || '',
        payee: raw.Payee || '',
        category: raw.Category || '',
        amount: raw.Amount || '',
        dueDate: raw['Due Date'] || '',
        status: raw.Status || '',
      },
    };
  }
}
