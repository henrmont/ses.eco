// core/services/auth.service.ts
import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { User } from '../models/user.model';

export interface LoginPayload {
  email?: string;
  login?: string;
  password: string;
  [key: string]: unknown;
}

export interface AuthTokenResponse {
  access_token?: string;
  token?: string;
  token_type?: string;
  expires_in?: number;
  user?: User;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  email: string;
  password: string;
  password_confirmation: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiAuthUrl;
  private readonly tokenKey = 'token';

  // Estado reativo do usuário autenticado (User base ou extensão de módulo)
  private readonly _currentUser = signal<User | null>(null);

  readonly currentUser = this._currentUser.asReadonly();
  readonly isAuthenticated = computed(() => !!this._currentUser());

  setCurrentUser<T extends User>(user: T | null): void {
    this._currentUser.set(user);
  }

  getCurrentUser<T extends User>(): T | null {
    return (this._currentUser() as T) ?? null;
  }

  getToken(): string | null {
    return window.localStorage.getItem(this.tokenKey);
  }

  setToken(token: string | null | undefined): void {
    if (token) {
      window.localStorage.setItem(this.tokenKey, token);
    }
  }

  clearSession(): void {
    window.localStorage.removeItem(this.tokenKey);
    this._currentUser.set(null);
  }

  login(data: LoginPayload): Observable<AuthTokenResponse> {
    return this.http.post<AuthTokenResponse>(`${this.apiUrl}/login`, data).pipe(
      tap((response) => {
        const token = response?.access_token || response?.token;
        this.setToken(token);
      })
    );
  }

  logout(): Observable<unknown> {
    return this.http.get(`${this.apiUrl}/logout`).pipe(
      tap(() => this.clearSession())
    );
  }

  me<T extends User = User>(): Observable<T> {
    return this.http.get<T>(`${this.apiUrl}/me`).pipe(
      tap((user) => this.setCurrentUser(user))
    );
  }

  refresh(): Observable<AuthTokenResponse> {
    return this.http.get<AuthTokenResponse>(`${this.apiUrl}/refresh`).pipe(
      tap((response) => {
        const token = response?.access_token || response?.token;
        this.setToken(token);
      })
    );
  }

  // Solicitar envio do e-mail com link de recuperação
  forgotPassword(payload: ForgotPasswordPayload): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/forgot-password`, payload);
  }

  // Redefinir a senha com o token recebido
  resetPassword(payload: ResetPasswordPayload): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/reset-password`, payload);
  }
}