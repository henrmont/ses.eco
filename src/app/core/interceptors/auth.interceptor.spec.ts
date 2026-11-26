// src/app/core/interceptors/auth.interceptor.spec.ts
import { HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';

import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let httpClient: HttpClient;
  let httpMock: HttpTestingController;
  let authServiceMock: {
    refresh: ReturnType<typeof vi.fn>;
  };
  let routerMock: {
    navigate: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();

    authServiceMock = {
      refresh: vi.fn().mockReturnValue(of({ access_token: 'new-mock-token' })),
    };

    routerMock = {
      navigate: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceMock },
        { provide: Router, useValue: routerMock },
      ],
    });

    httpClient = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    window.localStorage.clear();
  });

  it('deve ser criado com sucesso', () => {
    expect(authInterceptor).toBeTruthy();
  });

  it('deve adicionar o token de autorização no cabeçalho se ele existir no localStorage', () => {
    window.localStorage.setItem('token', 'my-initial-token');

    httpClient.get('/api/dados').subscribe();

    const req = httpMock.expectOne('/api/dados');
    expect(req.request.headers.get('Authorization')).toBe('Bearer my-initial-token');
    req.flush({});
  });

  it('não deve adicionar o cabeçalho Authorization se não houver token no localStorage', () => {
    httpClient.get('/api/dados').subscribe();

    const req = httpMock.expectOne('/api/dados');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('não deve tentar refresh em 401 se não houver token no localStorage', () => {
    let caughtError: HttpErrorResponse | undefined;

    httpClient.get('/api/publico').subscribe({
      error: (err: HttpErrorResponse) => {
        caughtError = err;
      },
    });

    const req = httpMock.expectOne('/api/publico');
    req.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(caughtError?.status).toBe(401);
    expect(authServiceMock.refresh).not.toHaveBeenCalled();
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  it('deve repassar erros diferentes de 401 e 403 sem tentar refresh', () => {
    let caughtError: HttpErrorResponse | undefined;
    window.localStorage.setItem('token', 'valid-token');

    httpClient.get('/api/erro-servidor').subscribe({
      error: (err: HttpErrorResponse) => {
        caughtError = err;
      },
    });

    const req = httpMock.expectOne('/api/erro-servidor');
    req.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

    expect(caughtError?.status).toBe(500);
    expect(authServiceMock.refresh).not.toHaveBeenCalled();
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  it('deve renovar o token em 401 e refazer a requisição original com o novo token', () => {
    window.localStorage.setItem('token', 'expired-token');
    let resultData: unknown;

    httpClient.get('/api/dados-protegidos').subscribe({
      next: (res) => {
        resultData = res;
      },
    });

    const firstReq = httpMock.expectOne('/api/dados-protegidos');
    expect(firstReq.request.headers.get('Authorization')).toBe('Bearer expired-token');
    firstReq.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(authServiceMock.refresh).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem('token')).toBe('new-mock-token');

    const retryReq = httpMock.expectOne('/api/dados-protegidos');
    expect(retryReq.request.headers.get('Authorization')).toBe('Bearer new-mock-token');
    retryReq.flush({ data: 'sucesso' });

    expect(resultData).toEqual({ data: 'sucesso' });
  });

  it('deve renovar o token também em respostas 403 quando houver token', () => {
    window.localStorage.setItem('token', 'expired-token');

    httpClient.get('/api/recurso-restrito').subscribe();

    const firstReq = httpMock.expectOne('/api/recurso-restrito');
    firstReq.flush('Forbidden', { status: 403, statusText: 'Forbidden' });

    expect(authServiceMock.refresh).toHaveBeenCalledTimes(1);

    const retryReq = httpMock.expectOne('/api/recurso-restrito');
    expect(retryReq.request.headers.get('Authorization')).toBe('Bearer new-mock-token');
    retryReq.flush({ ok: true });
  });

  it('deve limpar o token e redirecionar para /login se o refresh falhar', () => {
    window.localStorage.setItem('token', 'expired-token');
    authServiceMock.refresh.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 401 }))
    );

    let caughtError: unknown;
    httpClient.get('/api/dados-protegidos').subscribe({
      error: (err) => {
        caughtError = err;
      },
    });

    const firstReq = httpMock.expectOne('/api/dados-protegidos');
    firstReq.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(authServiceMock.refresh).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem('token')).toBeNull();
    expect(routerMock.navigate).toHaveBeenCalledWith(['/login']);
    expect(caughtError).toBeTruthy();
  });

  it('deve enfileirar requisições concorrentes durante o refresh e repetir todas com o novo token', () => {
    window.localStorage.setItem('token', 'expired-token');
    const refreshSubject$ = new Subject<{ access_token: string }>();
    authServiceMock.refresh.mockReturnValue(refreshSubject$);

    const responses: unknown[] = [];

    httpClient.get('/api/endpoint-1').subscribe((res) => responses.push(res));
    httpClient.get('/api/endpoint-2').subscribe((res) => responses.push(res));

    const initialReqs = httpMock.match((req) => req.url.includes('/api/endpoint-'));
    expect(initialReqs.length).toBe(2);

    initialReqs[0].flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });
    initialReqs[1].flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(authServiceMock.refresh).toHaveBeenCalledTimes(1);

    refreshSubject$.next({ access_token: 'refreshed-concurrent-token' });
    refreshSubject$.complete();

    const retryReqs = httpMock.match((req) => req.url.includes('/api/endpoint-'));
    expect(retryReqs.length).toBe(2);
    expect(retryReqs[0].request.headers.get('Authorization')).toBe('Bearer refreshed-concurrent-token');
    expect(retryReqs[1].request.headers.get('Authorization')).toBe('Bearer refreshed-concurrent-token');

    retryReqs[0].flush({ id: 1 });
    retryReqs[1].flush({ id: 2 });

    expect(responses).toEqual([{ id: 1 }, { id: 2 }]);
  });
});