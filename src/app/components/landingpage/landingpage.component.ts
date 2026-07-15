import { Component, OnDestroy, OnInit } from '@angular/core';
import { Observable, Subject, of } from 'rxjs';
import { delay, takeUntil, tap } from 'rxjs/operators';

interface Feature {
  id: number;
  title: string;
  description: string;
  icon: string;
}

interface PricingPlan {
  id: number;
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  cta: string;
  highlighted?: boolean;
}

@Component({
  selector: 'app-landingpage',
  templateUrl: './landingpage.component.html',
  styleUrls: ['./landingpage.component.css'],
})
export class LandingpageComponent implements OnInit, OnDestroy {
  private readonly destroy$ = new Subject<void>();
  isLoading = true;

  features$: Observable<Feature[]>;
  pricingPlans$: Observable<PricingPlan[]>;

  constructor() {
    this.features$ = of([]);
    this.pricingPlans$ = of([]);
  }

  ngOnInit(): void {
    this.loadContent();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  trackByFeature(_index: number, feature: Feature): number {
    return feature.id;
  }

  trackByPlan(_index: number, plan: PricingPlan): number {
    return plan.id;
  }

  scrollToSection(sectionId: string): void {
    if (typeof document === 'undefined') {
      return;
    }
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  get currentYear(): number {
    if (typeof Date !== 'undefined') {
      return new Date().getFullYear();
    }
    return 2026;
  }

  private loadContent(): void {
    const features: Feature[] = [
      {
        id: 1,
        title: 'Smart Bill Tracking',
        description: 'Automatically categorize and track all your bills in one place with intelligent reminders.',
        icon: 'receipt',
      },
      {
        id: 2,
        title: 'Payment Analytics',
        description: 'Gain insights into your spending patterns with detailed charts and exportable reports.',
        icon: 'chart',
      },
      {
        id: 3,
        title: 'Secure & Private',
        description: 'Your financial data is encrypted and protected with enterprise-grade security.',
        icon: 'shield',
      },
      {
        id: 4,
        title: 'Multi-Platform Sync',
        description: 'Access your bills from any device. Real-time sync keeps everything up to date.',
        icon: 'sync',
      },
    ];

    const plans: PricingPlan[] = [
      {
        id: 1,
        name: 'Starter',
        price: 'Free',
        period: 'forever',
        description: 'Perfect for individuals getting started.',
        features: ['Up to 10 bills', 'Basic analytics', 'Email reminders', '1 user'],
        cta: 'Get Started',
        highlighted: false,
      },
      {
        id: 2,
        name: 'Pro',
        price: '$9',
        period: '/month',
        description: 'For power users who need more.',
        features: ['Unlimited bills', 'Advanced analytics', 'SMS reminders', 'Export reports', 'Priority support'],
        cta: 'Start Free Trial',
        highlighted: true,
      },
      {
        id: 3,
        name: 'Enterprise',
        price: 'Custom',
        period: '',
        description: 'For teams and organizations.',
        features: ['Everything in Pro', 'Team management', 'API access', 'Dedicated support', 'Custom integrations'],
        cta: 'Contact Sales',
        highlighted: false,
      },
    ];

    of({ features, plans })
      .pipe(
        takeUntil(this.destroy$),
        delay(400),
        tap(() => {
          this.features$ = of(features);
          this.pricingPlans$ = of(plans);
          this.isLoading = false;
        }),
      )
      .subscribe();
  }
}
