import { ComponentFixture, TestBed, async } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

import { ViewBillComponent } from './view-bill.component';
import { SidebarComponent } from '../navbar/navbar.component';
import { BillService } from '../../services/bill.service';
import { AuthService } from '../../services/auth.service';
import { Bill, BillCategory, BillStatus } from '../../models/bill.model';

describe('ViewBillComponent', () => {
  let component: ViewBillComponent;
  let fixture: ComponentFixture<ViewBillComponent>;
  let billService: jasmine.SpyObj<BillService>;
  let authService: jasmine.SpyObj<AuthService>;

  const mockBill: Bill = {
    id: 'bill_view_123',
    userId: 'admin',
    name: 'Insurance Premium',
    payee: 'Health Insurance Co.',
    category: BillCategory.Insurance,
    amount: 8500,
    dueDate: '2024-12-15',
    status: BillStatus.Pending,
    accountNumber: 'POL-12345',
    notes: 'Annual premium payment',
    createdAt: '2024-06-01T00:00:00Z',
    updatedAt: '2024-06-01T00:00:00Z',
  };

  beforeEach(async(() => {
    const billServiceSpy = jasmine.createSpyObj('BillService', ['getBill', 'markAsPaid', 'deleteBill']);
    billServiceSpy.getBill.and.returnValue({
      subscribe: (observer: { next: (v: any) => void; error?: (e: any) => void; complete?: () => void }) => {
        observer.next(mockBill);
        observer.complete();
        return { unsubscribe: () => {} };
      },
    } as any);
    billServiceSpy.markAsPaid.and.returnValue({
      subscribe: (observer: { next: (v: any) => void; error?: (e: any) => void; complete?: () => void }) => {
        observer.next({ ...mockBill, status: BillStatus.Paid });
        observer.complete();
        return { unsubscribe: () => {} };
      },
    } as any);
    billServiceSpy.deleteBill.and.returnValue({
      subscribe: (observer: { next: (v: any) => void; error?: (e: any) => void; complete?: () => void }) => {
        observer.next(void 0);
        observer.complete();
        return { unsubscribe: () => {} };
      },
    } as any);

    const authServiceSpy = jasmine.createSpyObj('AuthService', ['isAuthenticated']);
    authServiceSpy.isAuthenticated.and.returnValue(true);

    TestBed.configureTestingModule({
      declarations: [ViewBillComponent, SidebarComponent],
      imports: [
        RouterTestingModule,
        HttpClientTestingModule,
        NoopAnimationsModule,
      ],
      providers: [
        { provide: BillService, useValue: billServiceSpy },
        { provide: AuthService, useValue: authServiceSpy },
      ],
    }).compileComponents();

    billService = TestBed.get(BillService) as jasmine.SpyObj<BillService>;
    authService = TestBed.get(AuthService) as jasmine.SpyObj<AuthService>;
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ViewBillComponent);
    component = fixture.componentInstance;
    (component as any).route = {
      snapshot: { paramMap: { get: () => 'bill_view_123' } },
    };
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load bill data after init', (done) => {
    setTimeout(() => {
      expect(component.bill).not.toBeNull();
      expect(component.bill && component.bill.name).toBe('Insurance Premium');
      expect(component.bill && component.bill.status).toBe(BillStatus.Pending);
      expect(component.isLoading).toBe(false);
      done();
    }, 400);
  });

  it('should expose BillStatus enum', () => {
    expect(component.BillStatus.Pending).toBe('PENDING');
    expect(component.BillStatus.Paid).toBe('PAID');
    expect(component.BillStatus.Overdue).toBe('OVERDUE');
  });

  it('should generate correct status CSS class', () => {
    expect(component.statusClass(BillStatus.Pending)).toBe('badge badge-pending');
    expect(component.statusClass(BillStatus.Paid)).toBe('badge badge-paid');
    expect(component.statusClass(BillStatus.Overdue)).toBe('badge badge-overdue');
  });

  it('should expose category labels', () => {
    expect(component.categoryLabels[BillCategory.Insurance]).toBe('Insurance');
  });

  it('should expose status labels', () => {
    expect(component.statusLabels[BillStatus.Pending]).toBe('Pending');
  });

  it('should mark bill as paid when not already paid', (done) => {
    setTimeout(() => {
      expect(component.bill && component.bill.status).toBe(BillStatus.Pending);
      component.markAsPaid();
      expect(component.isProcessing).toBe(true);
      setTimeout(() => {
        expect(component.bill && component.bill.status).toBe(BillStatus.Paid);
        expect(component.isProcessing).toBe(false);
        done();
      }, 100);
    }, 400);
  });

  it('should not mark already paid bill as paid', () => {
    component.bill = { ...mockBill, status: BillStatus.Paid };
    component.markAsPaid();
    expect(billService.markAsPaid).not.toHaveBeenCalled();
  });

  it('should open delete confirmation dialog', () => {
    component.openDeleteConfirm();
    expect(component.showDeleteConfirm).toBe(true);
    expect(component.deleteConfirmText).toBe('');
  });

  it('should close delete confirmation dialog', () => {
    component.openDeleteConfirm();
    component.closeDeleteConfirm();
    expect(component.showDeleteConfirm).toBe(false);
  });

  it('should not delete when confirmation text does not match', () => {
    component.bill = mockBill;
    component.openDeleteConfirm();
    component.deleteConfirmText = 'Wrong Name';
    component.remove();
    expect(billService.deleteBill).not.toHaveBeenCalled();
  });

  it('should delete when confirmation text matches', (done) => {
    component.bill = mockBill;
    component.openDeleteConfirm();
    component.deleteConfirmText = 'Insurance Premium';
    component.remove();
    setTimeout(() => {
      expect(billService.deleteBill).toHaveBeenCalledWith('bill_view_123');
      expect(component.isDeleting).toBe(false);
      done();
    }, 100);
  });

  it('should show error on mark as paid failure', (done) => {
    billService.markAsPaid.and.returnValue({
      subscribe: (observer: { next: (v: any) => void; error?: (e: any) => void; complete?: () => void }) => {
        observer.error(new Error('Payment failed'));
        return { unsubscribe: () => {} };
      },
    } as any);

    setTimeout(() => {
      component.markAsPaid();
      setTimeout(() => {
        expect(component.actionError).toContain('Payment failed');
        expect(component.isProcessing).toBe(false);
        done();
      }, 100);
    }, 400);
  });

  it('should show error when not authenticated', () => {
    authService.isAuthenticated.and.returnValue(false);
    const fixture2 = TestBed.createComponent(ViewBillComponent);
    const comp2 = fixture2.componentInstance;
    (comp2 as any).route = {
      snapshot: { paramMap: { get: () => 'bill_view_123' } },
    };
    fixture2.detectChanges();
    expect(comp2.loadError).toContain('signed in');
    expect(comp2.isLoading).toBe(false);
  });

  it('should show loadError when no id provided', () => {
    const fixture2 = TestBed.createComponent(ViewBillComponent);
    const comp2 = fixture2.componentInstance;
    (comp2 as any).route = {
      snapshot: { paramMap: { get: () => null } },
    };
    fixture2.detectChanges();
    expect(comp2.loadError).toContain('identifier');
  });
});
