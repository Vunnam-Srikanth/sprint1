import { ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { of, throwError } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { BillService } from '../../services/bill.service';
import { Bill, BillCategory, BillStatus } from '../../models/bill.model';
import { ScheduledpaymentmanagerComponent } from './scheduledpaymentmanager.component';

function makeBill(overrides: Partial<Bill> = {}): Bill {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: 'bill-1',
    userId: 'tester',
    name: 'Internet',
    payee: 'ISP',
    category: BillCategory.Subscription,
    amount: 29.99,
    dueDate: today,
    status: BillStatus.Pending,
    createdAt: '2026-07-01T00:00:00.000Z',
    updatedAt: '2026-07-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('ScheduledpaymentmanagerComponent', () => {
  let component: ScheduledpaymentmanagerComponent;
  let fixture: ComponentFixture<ScheduledpaymentmanagerComponent>;
  let billService: jasmine.SpyObj<BillService>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    billService = jasmine.createSpyObj<BillService>('BillService', [
      'getBills',
      'updateBill',
    ]);
    authService = ({
      currentUser: { username: 'tester', fullName: 'Test User', email: 't@e.com' },
    } as unknown) as jasmine.SpyObj<AuthService>;

    TestBed.configureTestingModule({
      declarations: [ScheduledpaymentmanagerComponent],
      providers: [
        FormBuilder,
        { provide: BillService, useValue: billService },
        { provide: AuthService, useValue: authService },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ScheduledpaymentmanagerComponent);
    component = fixture.componentInstance;
    localStorage.removeItem('paypilot_schedule_meta');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('uses OnPush change detection', () => {
    expect((ScheduledpaymentmanagerComponent as any).Éµcmp.changeDetection).toBe(
      ChangeDetectionStrategy.OnPush
    );
  });

  it('loads scheduled payments and flags upcoming ones', () => {
    const today = new Date().toISOString().slice(0, 10);
    billService.getBills.and.returnValue(
      of([
        makeBill({ id: 'a', dueDate: today }),
        makeBill({ id: 'b', dueDate: '2000-01-01' }),
      ])
    );
    fixture.detectChanges();

    expect(component.isLoading).toBe(false);
    expect(component.rows.length).toBe(2);
    expect(component.visibleRows.length).toBe(1);
    expect(component.visibleRows[0].bill.id).toBe('a');
  });

  it('shows an error message when loading fails', () => {
    billService.getBills.and.returnValue(throwError(new Error('nope')));
    fixture.detectChanges();

    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).toContain('nope');
  });

  it('pauses a schedule and persists metadata', () => {
    billService.getBills.and.returnValue(of([makeBill({ id: 'a' })]));
    fixture.detectChanges();

    const row = component.rows[0];
    expect(row.meta.paused).toBe(false);
    component.togglePause(row);

    expect(row.meta.paused).toBe(true);
    const stored = JSON.parse(localStorage.getItem('paypilot_schedule_meta') || '{}');
    expect(stored['a'].paused).toBe(true);
  });

  it('opens the editor and saves an updated amount', () => {
    const bill = makeBill({ id: 'a', amount: 10 });
    billService.getBills.and.returnValue(of([bill]));
    billService.updateBill.and.returnValue(of({ ...bill, amount: 50 }));
    fixture.detectChanges();

    component.openEditor(component.rows[0]);
    expect(component.editing).toBeTruthy();
    component.editorForm.patchValue({ amount: 50 });
    component.saveEditor();

    expect(billService.updateBill).toHaveBeenCalled();
    expect(component.rows[0].bill.amount).toBe(50);
    expect(component.editing).toBeNull();
    expect(component.successMessage).toContain('updated');
  });

  it('does not save the editor when the form is invalid', () => {
    billService.getBills.and.returnValue(of([makeBill({ id: 'a' })]));
    fixture.detectChanges();

    component.openEditor(component.rows[0]);
    component.editorForm.patchValue({ amount: -5 });
    component.editorForm.markAllAsTouched();
    component.saveEditor();

    expect(billService.updateBill).not.toHaveBeenCalled();
  });

  it('trackByRowId returns the bill id', () => {
    const row = { bill: makeBill({ id: 'z' }), meta: { frequency: 'MONTHLY' as const, paused: false }, upcoming: true };
    expect(component.trackByRowId(0, row)).toBe('z');
  });
});
