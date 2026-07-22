import { Injectable } from '@angular/core';
import { Observable, from, of } from 'rxjs';

declare const grecaptcha: any;

@Injectable({ providedIn: 'root' })
export class RecaptchaService {
  readonly siteKey = '6LemMUstAAAAAGd9H-GjH9lEUXjr3iNaEPYCQdsy';
  private scriptLoaded = false;

  // Loads the reCAPTCHA v2 script (checkbox widget).
  loadScript(): Observable<void> {
    if (this.scriptLoaded || typeof grecaptcha !== 'undefined') {
      return of(undefined);
    }
    return new Observable<void>((observer) => {
      const script = document.createElement('script');
      script.src = 'https://www.google.com/recaptcha/api.js';
      script.async = true;
      script.defer = true;
      script.onload = () => {
        this.scriptLoaded = true;
        observer.next();
        observer.complete();
      };
      script.onerror = (err) => observer.error(err);
      document.head.appendChild(script);
    });
  }

  // Programmatically renders a checkbox widget inside the given container and
  // resolves with its token. Use this if you want to render via the API.
  // Most templates just use <div class="g-recaptcha" [attr.data-sitekey]="...">.
  render(container: HTMLElement, action: 'login' | 'signup'): Observable<string> {
    return from(
      this.loadScript().toPromise().then(() =>
        grecaptcha.render(container, {
          sitekey: this.siteKey,
          action,
        })
      )
    );
  }

  // Reads the current token from a rendered widget.
  getResponse(widgetId?: number): string {
    return grecaptcha.getResponse(widgetId);
  }

  reset(widgetId?: number): void {
    grecaptcha.reset(widgetId);
  }
}
