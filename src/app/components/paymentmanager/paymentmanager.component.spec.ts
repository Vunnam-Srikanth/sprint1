import { ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { of, throwError } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { BillService } from '../../services/bill.service';
import { Bill, BillCategory, BillStatus } from '../../models/bill.model';
import { PaymentmanagerComponent } from './paymentmanager.component';

function makeBill(overrides: Partial<Bill> = {}): Bill {
  return {
    id: 'bill-1',
    userId: 'tester',
    name: 'Electricity',
    payee: 'Power Co',
    category: BillCategory.Utilities,
    amount: 45.5,
    dueDate: '2026-08-01',
    status: BillStatus.Pending,
    createdAt: '2026-07-01T00:00:00.000Z',
    updatedAt: '2026-07-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('PaymentmanagerComponent', () => {
  let component: PaymentmanagerComponent;
  let fixture: ComponentFixture<PaymentmanagerComponent>;
  let billService: jasmine.SpyObj<BillService>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    billService = jasmine.createSpyObj<BillService>('BillService', [
      'getBills',
      'updateBill',
      'markAsPaid',
      'deleteBill',
    ]);
    authService = ({
      currentUser: { username: 'tester', fullName: 'Test User', email: 't@e.com' },
    } as unknown) as jasmine.SpyObj<AuthService>;

    TestBed.configureTestingModule({
      declarations: [PaymentmanagerComponent],
      providers: [
        FormBuilder,
        { provide: BillService, useValue: billService },
        { provide: AuthService, useValue: authService },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(PaymentmanagerComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('uses OnPush change detection', () => {
    expect((PaymentmanagerComponent as any).Éµcmp.changeDetection).toBe(
      ChangeDetectionStrategy.OnPush
    );
  });

  it('loads bills and clears the loading flag', () => {
    billService.getBills.and.returnValue(of([makeBill()]));
    fixture.detectChanges();

    expect(component.isLoading).toBe(false);
    expect(component.rows.length).toBe(1);
    expect(component.filteredRows.length).toBe(1);
    expect(billService.getBills).toHaveBeenCalled();
  });

  it('sets an error message when loading fails', () => {
    billService.getBills.and.returnValue(throwError(new Error('boom')));
    fixture.detectChanges();

    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).toContain('boom');
  });

  it('filters rows by status', () => {
    billService.getBills.and.returnValue(
      of([
        makeBill({ id: 'a', status: BillStatus.Paid }),
        makeBill({ id: 'b', status: BillStatus.Pending }),
      ])
    );
    fixture.detectChanges();

    component.filterForm.patchValue({ status: BillStatus.Paid });
    component.applyFilters();

    expect(component.filteredRows.length).toBe(1);
    expect(component.filteredRows[0].bill.id).toBe('a');
  });

  it('toggles row selection and reports selected count', () => {
    billService.getBills.and.returnValue(of([makeBill({ id: 'a' }), makeBill({ id: 'b' })]));
    fixture.detectChanges();

    component.toggleRow(component.rows[0]);
    expect(component.selectedCount).toBe(1);
    component.toggleAll();
    expect(component.selectedCount).toBe(2);
  });

  it('marks a payment completed via updateBill', () => {
    const bill = makeBill({ status: BillStatus.Pending });
    billService.getBills.and.returnValue(of([bill]));
    billService.updateBill.and.returnValue(of({ ...bill, status: BillStatus.Paid }));
    fixture.detectChanges();

    component.markCompleted(bill, new MouseEvent('click'));

    expect(billService.updateBill).toHaveBeenCalled();
    expect(component.rows[0].bill.status).toBe(BillStatus.Paid);
    expect(component.successMessage).toContain('completed');
  });

  it('tears down subscriptions on destroy', () => {
    billService.getBills.and.returnValue(of([]));
    fixture.detectChanges();
    fixture.destroy();
    expect(() => component.ngOnDestroy()).not.toThrow();
  });
});
