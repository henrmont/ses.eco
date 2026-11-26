// core/services/auth.service.spec.ts
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { environment } from '../../../environments/environment';
import { User } from '../models/user.model';
import { AuthService, ForgotPasswordPayload, ResetPasswordPayload } from './auth.service';

describe('AuthService (Vitest)', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  const mockUser = {
    id: 1,
    name: 'Maria Silva',
    email: 'maria@ses.mt.gov.br',
  } as unknown as User;

  beforeEach(() => {
    window.localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        AuthService,
      ],
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    window.localStorage.clear();
  });

  it('deve criar o serviço com estado inicial desautenticado', () => {
    expect(service).toBeTruthy();
    expect(service.currentUser()).toBeNull();
    expect(service.getCurrentUser()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.getToken()).toBeNull();
  });

  describe('Gerenciamento de Token e Sessão', () => {
    it('deve salvar e recuperar o token apenas quando valor válido for informado', () => {
      service.setToken(null);
      service.setToken(undefined);
      service.setToken('');
      expect(service.getToken()).toBeNull();

      service.setToken('token-valido-123');
      expect(service.getToken()).toBe('token-valido-123');
    });

    it('deve atualizar currentUser e isAuthenticated via setCurrentUser e getCurrentUser', () => {
      service.setCurrentUser(mockUser);

      expect(service.currentUser()).toEqual(mockUser);
      expect(service.getCurrentUser<User>()).toEqual(mockUser);
      expect(service.isAuthenticated()).toBe(true);

      service.setCurrentUser(null);
      expect(service.currentUser()).toBeNull();
      expect(service.getCurrentUser()).toBeNull();
      expect(service.isAuthenticated()).toBe(false);
    });

    it('deve limpar token do localStorage e resetar currentUser em clearSession', () => {
      service.setToken('token-ativo');
      service.setCurrentUser(mockUser);

      service.clearSession();

      expect(window.localStorage.getItem('token')).toBeNull();
      expect(service.currentUser()).toBeNull();
      expect(service.isAuthenticated()).toBe(false);
    });
  });

  describe('Endpoints de Autenticação', () => {
    it('deve realizar login via POST e armazenar access_token', () => {
      const payload = { email: 'maria@ses.mt.gov.br', password: '123' };
      const response = { access_token: 'jwt-access-123', token_type: 'bearer' };

      service.login(payload).subscribe((res) => {
        expect(res).toEqual(response);
      });

      const req = httpMock.expectOne(`${environment.apiAuthUrl}/login`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(payload);
      req.flush(response);

      expect(service.getToken()).toBe('jwt-access-123');
    });

    it('deve realizar login suportando campo token quando access_token não vier', () => {
      const payload = { login: 'maria', password: '123' };
      const response = { token: 'jwt-fallback-456' };

      service.login(payload).subscribe();

      const req = httpMock.expectOne(`${environment.apiAuthUrl}/login`);
      req.flush(response);

      expect(service.getToken()).toBe('jwt-fallback-456');
    });

    it('deve realizar logout via GET e limpar a sessão', () => {
      service.setToken('token-ativo');
      service.setCurrentUser(mockUser);

      service.logout().subscribe((res) => {
        expect(res).toEqual({ message: 'Logout efetuado' });
      });

      const req = httpMock.expectOne(`${environment.apiAuthUrl}/logout`);
      expect(req.request.method).toBe('GET');
      req.flush({ message: 'Logout efetuado' });

      expect(service.getToken()).toBeNull();
      expect(service.currentUser()).toBeNull();
      expect(service.isAuthenticated()).toBe(false);
    });

    it('deve buscar dados do usuário via me() e atualizar currentUser', () => {
      service.me<User>().subscribe((user) => {
        expect(user).toEqual(mockUser);
      });

      const req = httpMock.expectOne(`${environment.apiAuthUrl}/me`);
      expect(req.request.method).toBe('GET');
      req.flush(mockUser);

      expect(service.currentUser()).toEqual(mockUser);
      expect(service.isAuthenticated()).toBe(true);
    });

    it('deve renovar token via refresh() e atualizar o token no localStorage', () => {
      service.refresh().subscribe((res) => {
        expect(res).toEqual({ access_token: 'novo-token-789' });
      });

      const req = httpMock.expectOne(`${environment.apiAuthUrl}/refresh`);
      expect(req.request.method).toBe('GET');
      req.flush({ access_token: 'novo-token-789' });

      expect(service.getToken()).toBe('novo-token-789');
    });

    it('deve solicitar recuperação de senha via POST em /forgot-password', () => {
      const payload: ForgotPasswordPayload = { email: 'maria@ses.mt.gov.br' };

      service.forgotPassword(payload).subscribe((res) => {
        expect(res).toEqual({ message: 'Enviado' });
      });

      const req = httpMock.expectOne(`${environment.apiAuthUrl}/forgot-password`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(payload);
      req.flush({ message: 'Enviado' });
    });

    it('deve redefinir senha via POST em /reset-password', () => {
      const payload: ResetPasswordPayload = {
        token: 'reset-token',
        email: 'maria@ses.mt.gov.br',
        password: 'nova-senha-123',
        password_confirmation: 'nova-senha-123',
      };

      service.resetPassword(payload).subscribe((res) => {
        expect(res).toEqual({ message: 'Senha redefinida' });
      });

      const req = httpMock.expectOne(`${environment.apiAuthUrl}/reset-password`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(payload);
      req.flush({ message: 'Senha redefinida' });
    });
  });
});