import {
  Component,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Output,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import {
  Bill,
  BillCategory,
  BillStatus,
  BILL_CATEGORY_OPTIONS,
  BILL_CATEGORY_LABELS,
  BILL_STATUS_OPTIONS,
} from '../../models/bill.model';

export interface FilterBillParams {
  status: 'ALL' | BillStatus;
  category: BillCategory | 'ALL';
  dateFrom: string | null;
  dateTo: string | null;
  searchText: string;
}

@Component({
  selector: 'app-filterbill',
  templateUrl: './filterbill.component.html',
  styleUrls: ['./filterbill.component.css'],
})
export class FilterbillComponent implements OnInit, OnDestroy {
  @Input() bills: ReadonlyArray<Bill> = [];
  @Output() filtersChange = new EventEmitter<FilterBillParams>();

  readonly categoryOptions: Array<{ value: BillCategory | 'ALL'; label: string }> = [
    { value: 'ALL', label: 'All Categories' },
    ...BILL_CATEGORY_OPTIONS,
  ];
  readonly statusOptions: Array<{ value: 'ALL' | BillStatus; label: string }> = [
    { value: 'ALL', label: 'All Statuses' },
    ...BILL_STATUS_OPTIONS,
  ];
  readonly categoryLabels = BILL_CATEGORY_LABELS;
  readonly BillStatus = BillStatus;

  filterForm: FormGroup;
  isExpanded = false;

  private readonly destroy$ = new Subject<void>();

  constructor(private readonly fb: FormBuilder) {
    this.filterForm = this.fb.group({
      status: ['ALL' as 'ALL' | BillStatus, [Validators.required]],
      category: ['ALL' as BillCategory | 'ALL', [Validators.required]],
      dateFrom: [''],
      dateTo: [''],
      searchText: [''],
    });
  }

  ngOnInit(): void {
    this.filterForm.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.emitFilters();
    });
  }

  toggleExpand(): void {
    this.isExpanded = !this.isExpanded;
  }

  resetFilters(): void {
    this.filterForm.reset({
      status: 'ALL',
      category: 'ALL',
      dateFrom: '',
      dateTo: '',
      searchText: '',
    });
    this.emitFilters();
  }

  get hasActiveFilters(): boolean {
    const { status, category, dateFrom, dateTo, searchText } = this.filterForm.value;
    return (
      status !== 'ALL' ||
      category !== 'ALL' ||
      !!dateFrom ||
      !!dateTo ||
      (searchText || '').trim().length > 0
    );
  }

  trackByOptionValue(_index: number, opt: { value: BillCategory | 'ALL'; label: string }): string {
    return String(opt.value);
  }

  private emitFilters(): void {
    const { status, category, dateFrom, dateTo, searchText } = this.filterForm.value;
    const params: FilterBillParams = {
      status: (status || 'ALL') as 'ALL' | BillStatus,
      category: (category || 'ALL') as BillCategory | 'ALL',
      dateFrom: dateFrom || null,
      dateTo: dateTo || null,
      searchText: (searchText || '').trim(),
    };
    this.filtersChange.emit(params);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
