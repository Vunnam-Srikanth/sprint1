import { ComponentFixture, TestBed, async } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

import { EditBillComponent } from './edit-bill.component';
import { SidebarComponent } from '../navbar/navbar.component';
import { BillService } from '../../services/bill.service';
import { AuthService } from '../../services/auth.service';
import { Bill, BillCategory, BillStatus } from '../../models/bill.model';

describe('EditBillComponent', () => {
  let component: EditBillComponent;
  let fixture: ComponentFixture<EditBillComponent>;
  let billService: jasmine.SpyObj<BillService>;
  let authService: jasmine.SpyObj<AuthService>;

  const mockBill: Bill = {
    id: 'bill_edit_123',
    userId: 'admin',
    name: 'Rent Payment',
    payee: 'Property Owner',
    category: BillCategory.Rent,
    amount: 12000,
    dueDate: '2024-12-01',
    status: BillStatus.Pending,
    accountNumber: 'ACC-998877',
    notes: 'Monthly rent for December',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  };

  beforeEach(async(() => {
    const billServiceSpy = jasmine.createSpyObj('BillService', ['getBill', 'updateBill']);
    billServiceSpy.getBill.and.returnValue({
      subscribe: (observer: { next: (v: any) => void; error?: (e: any) => void; complete?: () => void }) => {
        observer.next(mockBill);
        observer.complete();
        return { unsubscribe: () => {} };
      },
    } as any);
    billServiceSpy.updateBill.and.returnValue({
      subscribe: (observer: { next: (v: any) => void; error?: (e: any) => void; complete?: () => void }) => {
        observer.next(mockBill);
        observer.complete();
        return { unsubscribe: () => {} };
      },
    } as any);

    const authServiceSpy = jasmine.createSpyObj('AuthService', ['isAuthenticated']);
    authServiceSpy.isAuthenticated.and.returnValue(true);

    TestBed.configureTestingModule({
      declarations: [EditBillComponent, SidebarComponent],
      imports: [
        ReactiveFormsModule,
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
    fixture = TestBed.createComponent(EditBillComponent);
    component = fixture.componentInstance;
    (component as any).billId = 'bill_edit_123';
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load and patch bill data', (done) => {
    setTimeout(() => {
      const nameCtrl = component.billForm.get('name');
      const payeeCtrl = component.billForm.get('payee');
      const amountCtrl = component.billForm.get('amount');
      const categoryCtrl = component.billForm.get('category');
      const statusCtrl = component.billForm.get('status');
      const accountCtrl = component.billForm.get('accountNumber');
      const notesCtrl = component.billForm.get('notes');
      expect(nameCtrl && nameCtrl.value).toBe('Rent Payment');
      expect(payeeCtrl && payeeCtrl.value).toBe('Property Owner');
      expect(amountCtrl && amountCtrl.value).toBe(12000);
      expect(categoryCtrl && categoryCtrl.value).toBe(BillCategory.Rent);
      expect(statusCtrl && statusCtrl.value).toBe(BillStatus.Pending);
      expect(accountCtrl && accountCtrl.value).toBe('ACC-998877');
      expect(notesCtrl && notesCtrl.value).toBe('Monthly rent for December');
      done();
    }, 400);
  });

  it('should set isLoading to false after loading', (done) => {
    setTimeout(() => {
      expect(component.isLoading).toBe(false);
      done();
    }, 400);
  });

  it('should set loadError when not authenticated', () => {
    authService.isAuthenticated.and.returnValue(false);
    const fixture2 = TestBed.createComponent(EditBillComponent);
    const comp2 = fixture2.componentInstance;
    fixture2.detectChanges();
    expect(comp2.loadError).toContain('signed in');
    expect(comp2.isLoading).toBe(false);
  });

  it('should set loadError when no billId provided', () => {
    const fixture2 = TestBed.createComponent(EditBillComponent);
    const comp2 = fixture2.componentInstance;
    (comp2 as any).billId = null;
    fixture2.detectChanges();
    expect(comp2.loadError).toContain('identifier');
    expect(comp2.isLoading).toBe(false);
  });

  it('should not call updateBill when form is invalid', () => {
    component.submit();
    expect(billService.updateBill).not.toHaveBeenCalled();
  });

  it('should call updateBill on valid submit', () => {
    component.billForm.patchValue({
      name: 'Updated Rent',
      payee: 'Property Owner',
      category: BillCategory.Rent,
      amount: 13000,
      dueDate: '2024-12-01',
      status: BillStatus.Pending,
      accountNumber: 'ACC-998877',
      notes: 'Updated notes',
    });

    component.submit();
    expect(billService.updateBill).toHaveBeenCalledWith('bill_edit_123', jasmine.any(Object));
  });

  it('should show error message on update failure', (done) => {
    billService.updateBill.and.returnValue({
      subscribe: (observer: { next: (v: any) => void; error?: (e: any) => void; complete?: () => void }) => {
        observer.error(new Error('Update failed'));
        return { unsubscribe: () => {} };
      },
    } as any);

    component.billForm.patchValue({
      name: 'Updated Rent',
      payee: 'Property Owner',
      category: BillCategory.Rent,
      amount: 13000,
      dueDate: '2024-12-01',
      status: BillStatus.Pending,
    });

    component.submit();
    setTimeout(() => {
      expect(component.errorMessage).toContain('Update failed');
      expect(component.isSubmitting).toBe(false);
      done();
    }, 0);
  });

  it('should expose category and status options', () => {
    expect(component.categoryOptions.length).toBeGreaterThan(0);
    expect(component.statusOptions.length).toBeGreaterThan(0);
  });

  it('should handle null billId gracefully', () => {
    const fixture2 = TestBed.createComponent(EditBillComponent);
    const comp2 = fixture2.componentInstance;
    (comp2 as any).billId = null;
    fixture2.detectChanges();
    expect(comp2.loadError).toContain('identifier');
  });
});
