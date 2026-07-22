import { ComponentFixture, TestBed, async } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

import { DashboardComponent } from './dashboard.component';
import { SidebarComponent } from '../navbar/navbar.component';
import { BillService } from '../../services/bill.service';
import { AuthService } from '../../services/auth.service';
import { Bill, BillCategory, BillStatus, BillSummary } from '../../models/bill.model';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;
  let billService: jasmine.SpyObj<BillService>;
  let authService: jasmine.SpyObj<AuthService>;

  const mockBills: Bill[] = [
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
      name: 'Insurance',
      payee: 'Health Ins.',
      category: BillCategory.Insurance,
      amount: 8500,
      dueDate: '2024-10-01',
      status: BillStatus.Overdue,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
    },
  ];

  const mockSummary: BillSummary = {
    total: 3,
    pending: 1,
    paid: 1,
    overdue: 1,
    outstandingAmount: 10000,
  };

  beforeEach(async(() => {
    const billServiceSpy = jasmine.createSpyObj('BillService', ['getBills', 'getSummary']);
    billServiceSpy.getBills.and.returnValue({
      subscribe: (observer: { next: (v: any) => void; error?: (e: any) => void; complete: () => void }) => {
        observer.next(mockBills);
        observer.complete();
        return { unsubscribe: () => {} };
      },
    } as any);
    billServiceSpy.getSummary.and.returnValue({
      subscribe: (observer: { next: (v: any) => void; error?: (e: any) => void; complete: () => void }) => {
        observer.next(mockSummary);
        observer.complete();
        return { unsubscribe: () => {} };
      },
    } as any);

    const authServiceSpy = jasmine.createSpyObj('AuthService', ['isAuthenticated']);
    authServiceSpy.isAuthenticated.and.returnValue(true);

    TestBed.configureTestingModule({
      declarations: [DashboardComponent, SidebarComponent],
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
    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load bills and summary data', (done) => {
    setTimeout(() => {
      expect(component.bills.length).toBe(3);
      expect(component.summary.total).toBe(3);
      expect(component.summary.pending).toBe(1);
      expect(component.summary.overdue).toBe(1);
      expect(component.isLoading).toBe(false);
      done();
    }, 400);
  });

  it('should filter bills by ALL status', (done) => {
    setTimeout(() => {
      component.setFilter('ALL');
      const filtered = (component as any).applyFilter(component.bills);
      expect(filtered.length).toBe(3);
      done();
    }, 400);
  });

  it('should filter bills by Pending status', (done) => {
    setTimeout(() => {
      component.setFilter(BillStatus.Pending);
      const filtered = (component as any).applyFilter(component.bills);
      expect(filtered.length).toBe(1);
      expect(filtered[0].name).toBe('Electricity');
      done();
    }, 400);
  });

  it('should filter bills by Paid status', (done) => {
    setTimeout(() => {
      component.setFilter(BillStatus.Paid);
      const filtered = (component as any).applyFilter(component.bills);
      expect(filtered.length).toBe(1);
      expect(filtered[0].name).toBe('Rent');
      done();
    }, 400);
  });

  it('should filter bills by Overdue status', (done) => {
    setTimeout(() => {
      component.setFilter(BillStatus.Overdue);
      const filtered = (component as any).applyFilter(component.bills);
      expect(filtered.length).toBe(1);
      expect(filtered[0].name).toBe('Insurance');
      done();
    }, 400);
  });

  it('should report active filter correctly', () => {
    expect(component.isFilterActive('ALL')).toBe(true);
    component.setFilter(BillStatus.Pending);
    expect(component.isFilterActive(BillStatus.Pending)).toBe(true);
    expect(component.isFilterActive('ALL')).toBe(false);
  });

  it('should generate correct status CSS class', () => {
    expect(component.statusClass(BillStatus.Pending)).toBe('badge badge-pending');
    expect(component.statusClass(BillStatus.Paid)).toBe('badge badge-paid');
    expect(component.statusClass(BillStatus.Overdue)).toBe('badge badge-overdue');
  });

  it('should expose BillStatus enum', () => {
    expect(component.BillStatus.Pending).toBe('PENDING');
    expect(component.BillStatus.Paid).toBe('PAID');
    expect(component.BillStatus.Overdue).toBe('OVERDUE');
  });

  it('should expose category labels', () => {
    expect(component.categoryLabels[BillCategory.Utilities]).toBe('Utilities');
  });

  it('should compute chart bars correctly', (done) => {
    setTimeout(() => {
      const bars = (component as any).computeChartBars();
      expect(bars.length).toBeGreaterThan(0);
      const utilitiesBar = bars.find((b) => b.category === BillCategory.Utilities);
      if (utilitiesBar) {
        expect(utilitiesBar.total).toBe(1500);
      }
      done();
    }, 400);
  });

  it('should sort chart bars by total descending', (done) => {
    setTimeout(() => {
      const bars = (component as any).computeChartBars();
      for (let i = 0; i < bars.length - 1; i++) {
        expect(bars[i].total).toBeGreaterThanOrEqual(bars[i + 1].total);
      }
      done();
    }, 400);
  });

  it('should track bill by id', () => {
    const bill = mockBills[0];
    expect(component.trackById(0, bill)).toBe('bill_1');
  });

  it('should show error when not authenticated', () => {
    authService.isAuthenticated.and.returnValue(false);
    const fixture2 = TestBed.createComponent(DashboardComponent);
    const comp2 = fixture2.componentInstance;
    fixture2.detectChanges();
    expect(comp2.loadError).toContain('signed in');
    expect(comp2.isLoading).toBe(false);
  });

  it('should show error on data load failure', (done) => {
    billService.getBills.and.returnValue({
      subscribe: (observer: { next: (v: any) => void; error: (e: any) => void; complete?: () => void }) => {
        observer.error(new Error('Load failed'));
        return { unsubscribe: () => {} };
      },
    } as any);

    const fixture2 = TestBed.createComponent(DashboardComponent);
    const comp2 = fixture2.componentInstance;
    fixture2.detectChanges();

    setTimeout(() => {
      expect(comp2.loadError).toContain('Load failed');
      expect(comp2.isLoading).toBe(false);
      done();
    }, 400);
  });
});
