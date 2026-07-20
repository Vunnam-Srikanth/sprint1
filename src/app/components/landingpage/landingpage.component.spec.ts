import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { LandingpageComponent } from './landingpage.component';

describe('LandingpageComponent', () => {
  let component: LandingpageComponent;
  let fixture: ComponentFixture<LandingpageComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [LandingpageComponent],
      imports: [RouterTestingModule],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(LandingpageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    component.ngOnDestroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should start in loading state', () => {
    expect(component.isLoading).toBe(true);
  });

  it('should load features and pricing after delay', (done) => {
    setTimeout(() => {
      expect(component.isLoading).toBe(false);
      component.features$.subscribe(features => {
        expect(features.length).toBeGreaterThan(0);
      });
      component.pricingPlans$.subscribe(plans => {
        expect(plans.length).toBeGreaterThan(0);
      });
      done();
    }, 600);
  });

  it('should have 4 features', (done) => {
    setTimeout(() => {
      component.features$.subscribe(features => {
        expect(features.length).toBe(4);
      });
      done();
    }, 600);
  });

  it('should have 3 pricing plans', (done) => {
    setTimeout(() => {
      component.pricingPlans$.subscribe(plans => {
        expect(plans.length).toBe(3);
      });
      done();
    }, 600);
  });

  it('should track features by id', () => {
    const feature = { id: 1, title: 'Test', description: 'Desc', icon: 'test' };
    expect(component.trackByFeature(0, feature)).toBe(1);
  });

  it('should track plans by id', () => {
    const plan = { id: 2, name: 'Pro', price: '$9', period: '/mo', description: 'desc', features: [], cta: 'Go' };
    expect(component.trackByPlan(0, plan)).toBe(2);
  });
});
