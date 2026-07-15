import { Component } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent {
  title = 'Paypilot';
  showChrome = true;

  private readonly chromeLess = [
    '/landing',
    '/login',
    '/register',
    '/signup',
    '/forgot-password',
    '/reset-password',
    '/verify-otp',
    '/sent-otp',
  ];

  constructor(private router: Router) {
    this.updateChrome(this.router.url);
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe((e: NavigationEnd) => this.updateChrome(e.urlAfterRedirects));
  }

  private updateChrome(url: string): void {
    const path = url.split('?')[0].split('#')[0];
    this.showChrome = !this.chromeLess.some(
      (p) => path === p || path.startsWith(p + '/'),
    );
  }
}
