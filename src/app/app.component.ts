import { Component, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { interval } from 'rxjs';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent implements OnInit {
  title = 'PayPilot';
  showChrome = true;
  sidebarCollapsed = false;
  currentTime = new Date();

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

  ngOnInit(): void {
    interval(1000).subscribe(() => {
      this.currentTime = new Date();
    });
  }

  toggleSidebar(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }

  private updateChrome(url: string): void {
    const path = url.split('?')[0].split('#')[0];
    this.showChrome = !this.chromeLess.some(
      (p) => path === p || path.startsWith(p + '/'),
    );
  }
}
