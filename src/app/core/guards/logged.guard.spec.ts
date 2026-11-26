// src/app/core/guards/logged.guard.spec.ts
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateChildFn,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { firstValueFrom, isObservable, of, throwError } from 'rxjs';

import { AuthService } from '../services/auth.service';
import { loggedGuard } from './logged.guard';

describe('loggedGuard', () => {
  let router: Router;
  let authServiceMock: {
    me: ReturnType<typeof vi.fn>;
  };

  const executeGuard: CanActivateChildFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => loggedGuard(...guardParameters));

  const runGuard = async (url = '/login'): Promise<boolean> => {
    const route = {} as ActivatedRouteSnapshot;
    const state = { url } as RouterStateSnapshot;
    const result = await TestBed.runInInjectionContext(() =>
      loggedGuard(route, state)
    );

    if (isObservable(result)) {
      const resolved = await firstValueFrom(result);
      return !(resolved instanceof UrlTree) && Boolean(resolved);
    }

    return !(result instanceof UrlTree) && Boolean(result);
  };

  beforeEach(() => {
    window.localStorage.clear();

    authServiceMock = {
      me: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
      ],
    });

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it('should be created', () => {
    expect(executeGuard).toBeTruthy();
  });

  it('deve permitir acesso quando não há token no localStorage', async () => {
    const allowed = await runGuard('/login');

    expect(allowed).toBe(true);
    expect(authServiceMock.me).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('deve redirecionar para /principal e retornar false quando a sessão for válida', async () => {
    window.localStorage.setItem('token', 'valid-token');
    authServiceMock.me.mockReturnValue(of({ is_valid: true }));

    const allowed = await runGuard('/login');

    expect(allowed).toBe(false);
    expect(router.navigate).toHaveBeenCalledWith(['/principal']);
    expect(window.localStorage.getItem('token')).toBe('valid-token');
  });

  it('deve limpar o localStorage e permitir acesso quando is_valid for false', async () => {
    window.localStorage.setItem('token', 'expired-token');
    authServiceMock.me.mockReturnValue(of({ is_valid: false }));

    const allowed = await runGuard('/login');

    expect(allowed).toBe(true);
    expect(window.localStorage.length).toBe(0);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('deve limpar o localStorage e permitir acesso quando me() lançar erro', async () => {
    window.localStorage.setItem('token', 'invalid-token');
    authServiceMock.me.mockReturnValue(throwError(() => new Error('Unauthorized')));

    const allowed = await runGuard('/login');

    expect(allowed).toBe(true);
    expect(window.localStorage.length).toBe(0);
    expect(router.navigate).not.toHaveBeenCalled();
  });
});