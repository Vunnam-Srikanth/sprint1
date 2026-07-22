import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
  captcha: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  captcha: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly baseUrl = 'http://localhost:9010/api/user';

  constructor(private http: HttpClient) {}

  signup(payload: SignupPayload): Observable<any> {
    return this.http.post(`${this.baseUrl}/signup`, payload);
  }

  login(payload: LoginPayload): Observable<any> {
    return this.http.post(`${this.baseUrl}/login`, payload);
  }

  getSiteKey(): Observable<{ siteKey: string }> {
    return this.http.get<{ siteKey: string }>(`${this.baseUrl}/recaptcha-site-key`);
  }
}
