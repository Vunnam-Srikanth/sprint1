import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, Subject, of } from 'rxjs';
import { catchError, finalize, takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { BillService } from '../../services/bill.service';
import {
  TransactionImportPreview,
  TransactionImportService,
} from '../../services/transaction-import.service';
import { ParsedTransaction } from '../../services/transaction-import.service';

interface ImportResult {
  created: number;
  updated: number;
  skipped: number;
  failed: number;
}

@Component({
  selector: 'app-transaction-import',
  templateUrl: './transaction-import.component.html',
  styleUrls: ['./transaction-import.component.css'],
})
export class TransactionImportComponent implements OnInit, OnDestroy {
  fileName = '';
  preview: TransactionImportPreview | null = null;
  isParsing = false;
  isImporting = false;
  errorMessage = '';
  result: ImportResult | null = null;

  skipDuplicates = true;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly importService: TransactionImportService,
    private readonly billService: BillService,
    private readonly authService: AuthService,
    private readonly router: Router,
    private readonly cdRef: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    if (!this.authService.isAuthenticated()) {
      this.errorMessage = 'You must be signed in to import transactions.';
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files && input.files[0];
    if (!file) {
      return;
    }
    this.reset();
    this.fileName = file.name;
    this.isParsing = true;
    this.cdRef.markForCheck();

    const reader = new FileReader();
    reader.onload = () => {
      const text = (reader.result as string) || '';
      const existingIds = this.billService.getExistingIds();
      try {
        this.preview = this.importService.preview(text, existingIds);
      } catch (err) {
        this.errorMessage = err instanceof Error ? err.message : 'Failed to parse the file.';
      } finally {
        this.isParsing = false;
        this.cdRef.markForCheck();
      }
    };
    reader.onerror = () => {
      this.isParsing = false;
      this.errorMessage = 'Could not read the selected file.';
      this.cdRef.markForCheck();
    };
    reader.readAsText(file);
  }

  get validCount(): number {
    return this.preview ? this.preview.valid.length : 0;
  }

  get invalidCount(): number {
    return this.preview ? this.preview.invalid.length : 0;
  }

  get wouldImport(): number {
    if (!this.preview) {
      return 0;
    }
    return this.skipDuplicates
      ? this.validCount - this.preview.duplicateIds.length
      : this.validCount;
  }

  runImport(): void {
    if (!this.preview || this.validCount === 0 || this.isImporting) {
      return;
    }
    this.isImporting = true;
    this.errorMessage = '';
    this.result = null;
    this.cdRef.markForCheck();

    const { payloads, skipped } = this.importService.toPayloads(this.preview, {
      skipDuplicates: this.skipDuplicates,
    });

    (this.billService.importBills(payloads) as Observable<{ created: number; updated: number; failed: number }>)
      .pipe(
        takeUntil(this.destroy$),
        catchError((err) => {
          this.errorMessage = err && err.message ? err.message : 'Import failed.';
          return of({ created: 0, updated: 0, failed: payloads.length });
        }),
        finalize(() => {
          this.isImporting = false;
          this.cdRef.markForCheck();
        }),
      )
      .subscribe((res) => {
        this.result = {
          created: res.created,
          updated: res.updated,
          skipped: skipped.length,
          failed: res.failed,
        };
        this.cdRef.markForCheck();
      });
  }

  reset(): void {
    this.preview = null;
    this.fileName = '';
    this.result = null;
    this.errorMessage = '';
    this.skipDuplicates = true;
    this.cdRef.markForCheck();
  }

  goToBills(): void {
    this.router.navigate(['/bills']);
  }

  formatAmount(raw: string): string {
    const n = Number(raw.replace(/[,\s₹$€£]/g, ''));
    if (!Number.isFinite(n)) {
      return raw;
    }
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(n);
  }

  trackByLine(_index: number, row: ParsedTransaction): number {
    return row.line;
  }
}
