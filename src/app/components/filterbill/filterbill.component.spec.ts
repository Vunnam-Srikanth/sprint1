import { ComponentFixture, TestBed, async } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

import { FilterbillComponent, FilterBillParams } from './filterbill.component';
import { Bill, BillCategory, BillStatus } from '../../models/bill.model';

describe('FilterbillComponent', () => {
  let component: FilterbillComponent;
  let fixture: ComponentFixture<FilterbillComponent>;

  const mockBills: ReadonlyArray<Bill> = [
    {
      id: 'bill_1',
      userId: 'admin',
      name: 'Electricity',
      payee: 'State Power',
      category: BillCategory.Utilities,
      amount: 1500,
      dueDate: '2024-12-01',
      status: BillStatus.Pending,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
    },
    {
      id: 'bill_2',
      userId: 'admin',
      name: 'Rent',
      payee: 'Landlord',
      category: BillCategory.Rent,
      amount: 12000,
      dueDate: '2024-11-01',
      status: BillStatus.Paid,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
    },
    {
      id: 'bill_3',
      userId: 'admin',
      name: 'Internet',
      payee: 'Broadband Co.',
      category: BillCategory.Telecom,
      amount: 999,
      dueDate: '2024-12-10',
      status: BillStatus.Pending,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
    },
  ];

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [FilterbillComponent],
      imports: [ReactiveFormsModule, RouterTestingModule, HttpClientTestingModule, NoopAnimationsModule],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(FilterbillComponent);
    component = fixture.componentInstance;
    component.bills = mockBills;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialise with ALL filters', () => {
    const statusCtrl = component.filterForm.get('status');
    const categoryCtrl = component.filterForm.get('category');
    const dateFromCtrl = component.filterForm.get('dateFrom');
    const dateToCtrl = component.filterForm.get('dateTo');
    const searchCtrl = component.filterForm.get('searchText');
    expect(statusCtrl && statusCtrl.value).toBe('ALL');
    expect(categoryCtrl && categoryCtrl.value).toBe('ALL');
    expect(dateFromCtrl && dateFromCtrl.value).toBe('');
    expect(dateToCtrl && dateToCtrl.value).toBe('');
    expect(searchCtrl && searchCtrl.value).toBe('');
  });

  it('should report no active filters on init', () => {
    expect(component.hasActiveFilters).toBe(false);
  });

  it('should emit filters on form value change', (done) => {
    component.filtersChange.subscribe((params) => {
      expect(params.status).toBe(BillStatus.Pending);
      expect(params.category).toBe('ALL');
      done();
    });
    component.filterForm.patchValue({ status: BillStatus.Pending });
  });

  it('should toggle expand state', () => {
    expect(component.isExpanded).toBe(false);
    component.toggleExpand();
    expect(component.isExpanded).toBe(true);
    component.toggleExpand();
    expect(component.isExpanded).toBe(false);
  });

  it('should reset all filters to default', () => {
    component.filterForm.patchValue({
      status: BillStatus.Pending,
      category: BillCategory.Utilities,
      dateFrom: '2024-01-01',
      dateTo: '2024-12-31',
      searchText: 'Electricity',
    });

    expect(component.hasActiveFilters).toBe(true);

    component.resetFilters();

    const statusCtrl2 = component.filterForm.get('status');
    const categoryCtrl2 = component.filterForm.get('category');
    const dateFromCtrl2 = component.filterForm.get('dateFrom');
    const dateToCtrl2 = component.filterForm.get('dateTo');
    const searchCtrl2 = component.filterForm.get('searchText');
    expect(statusCtrl2 && statusCtrl2.value).toBe('ALL');
    expect(categoryCtrl2 && categoryCtrl2.value).toBe('ALL');
    expect(dateFromCtrl2 && dateFromCtrl2.value).toBe('');
    expect(dateToCtrl2 && dateToCtrl2.value).toBe('');
    expect(searchCtrl2 && searchCtrl2.value).toBe('');
    expect(component.hasActiveFilters).toBe(false);
  });

  it('should detect active filters correctly', () => {
    component.filterForm.patchValue({ status: BillStatus.Pending });
    expect(component.hasActiveFilters).toBe(true);

    component.filterForm.patchValue({ status: 'ALL', category: BillCategory.Utilities });
    expect(component.hasActiveFilters).toBe(true);

    component.resetFilters();
    expect(component.hasActiveFilters).toBe(false);
  });

  it('should emit correct FilterBillParams structure', (done) => {
    let emittedParams: FilterBillParams | undefined;
    component.filtersChange.subscribe((params) => {
      emittedParams = params;
    });

    component.filterForm.patchValue({
      status: BillStatus.Overdue,
      category: BillCategory.CreditCard,
      dateFrom: '2024-01-01',
      dateTo: '2024-06-30',
      searchText: 'payment',
    });

    setTimeout(() => {
      expect(emittedParams).toBeDefined();
      expect(emittedParams!.status).toBe(BillStatus.Overdue);
      expect(emittedParams!.category).toBe(BillCategory.CreditCard);
      expect(emittedParams!.dateFrom).toBe('2024-01-01');
      expect(emittedParams!.dateTo).toBe('2024-06-30');
      expect(emittedParams!.searchText).toBe('payment');
      done();
    }, 50);
  });

  it('should expose category options', () => {
    expect(component.categoryOptions.length).toBeGreaterThan(0);
    expect(component.categoryOptions[0].value).toBe('ALL');
    expect(component.categoryOptions[1].value).toBe(BillCategory.Utilities);
  });

  it('should expose status options', () => {
    expect(component.statusOptions.length).toBeGreaterThan(0);
    expect(component.statusOptions[0].value).toBe('ALL');
    expect(component.statusOptions[1].value).toBe(BillStatus.Pending);
  });

  it('should expose BillStatus enum', () => {
    expect(component.BillStatus.Pending).toBe('PENDING');
    expect(component.BillStatus.Paid).toBe('PAID');
  });

  it('should require status and category fields', () => {
    const statusCtrl = component.filterForm.get('status');
    const categoryCtrl = component.filterForm.get('category');
    if (statusCtrl) {
      statusCtrl.setValue('');
    }
    if (categoryCtrl) {
      categoryCtrl.setValue('');
    }
    expect(statusCtrl && statusCtrl.invalid).toBe(true);
    expect(categoryCtrl && categoryCtrl.invalid).toBe(true);
  });

  it('should trim search text in emitted params', (done) => {
    component.filtersChange.subscribe((params) => {
      expect(params.searchText).toBe('test');
      done();
    });
    component.filterForm.patchValue({ searchText: '  test  ' });
  });

  it('should track option values correctly', () => {
    const opt = component.categoryOptions[0];
    expect(component.trackByOptionValue(0, opt)).toBe('ALL');
  });
});
