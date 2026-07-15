import { ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { of, throwError } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { BillService } from '../../services/bill.service';
import { Bill, BillCategory, BillStatus } from '../../models/bill.model';
import { PaymentHistoryComponent } from './payment-history.component';

function makeBill(overrides: Partial<Bill> = {}): Bill {
  return {
    id: 'bill-1',
    userId: 'tester',
    name: 'Rent',
    payee: 'Landlord',
    category: BillCategory.Rent,
    amount: 1200,
    dueDate: '2026-08-15',
    status: BillStatus.Paid,
    createdAt: '2026-07-01T00:00:00.000Z',
    updatedAt: '2026-07-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('PaymentHistoryComponent', () => {
  let component: PaymentHistoryComponent;
  let fixture: ComponentFixture<PaymentHistoryComponent>;
  let billService: jasmine.SpyObj<BillService>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    billService = jasmine.createSpyObj<BillService>('BillService', ['getBills']);
    authService = ({
      currentUser: { username: 'tester', fullName: 'Test User', email: 't@e.com' },
    } as unknown) as jasmine.SpyObj<AuthService>;

    TestBed.configureTestingModule({
      declarations: [PaymentHistoryComponent],
      providers: [
        FormBuilder,
        { provide: BillService, useValue: billService },
        { provide: AuthService, useValue: authService },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(PaymentHistoryComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('uses OnPush change detection', () => {
    expect((PaymentHistoryComponent as any).Éµcmp.changeDetection).toBe(
      ChangeDetectionStrategy.OnPush
    );
  });

  it('loads transactions and clears the loading flag', () => {
    billService.getBills.and.returnValue(of([makeBill()]));
    fixture.detectChanges();

    expect(component.isLoading).toBe(false);
    expect(component.transactions.length).toBe(1);
    expect(component.filtered.length).toBe(1);
  });

  it('sets an error message when loading fails', () => {
    billService.getBills.and.returnValue(throwError(new Error('fail')));
    fixture.detectChanges();

    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).toContain('fail');
  });

  it('filters transactions by date range and status', () => {
    billService.getBills.and.returnValue(
      of([
        makeBill({ id: 'a', dueDate: '2026-08-15', status: BillStatus.Paid }),
        makeBill({ id: 'b', dueDate: '2026-01-10', status: BillStatus.Pending }),
      ])
    );
    fixture.detectChanges();

    component.filterForm.patchValue({ fromDate: '2026-08-01', toDate: '2026-08-31' });
    component.applyFilters();
    expect(component.filtered.map((b) => b.id)).toEqual(['a']);
  });

  it('opens and closes the detail view', () => {
    const bill = makeBill({ id: 'a' });
    billService.getBills.and.returnValue(of([bill]));
    fixture.detectChanges();

    component.viewDetail(bill);
    expect(component.selected).toBe(bill);
    component.closeDetail();
    expect(component.selected).toBeNull();
  });

  it('builds a CSV string from the filtered transactions', () => {
    billService.getBills.and.returnValue(of([makeBill({ id: 'a', name: 'Rent, Inc' })]));
    fixture.detectChanges();

    const csv = (component as any).buildCsv(component.filtered);
    expect(csv.split('\n')[0]).toContain('ID,Name,Payee');
    expect(csv).toContain('"Rent, Inc"');
  });

  it('trackById returns the bill id', () => {
    expect(component.trackById(0, makeBill({ id: 'k' }))).toBe('k');
  });
});
