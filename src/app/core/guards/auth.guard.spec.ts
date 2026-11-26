// src/app/core/guards/auth.guard.spec.ts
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

import { AvaliableModules } from '../enums/avaliable-modules';
import { AuthService } from '../services/auth.service';
import { MessageService } from '../services/message.service';
import { ProfileService } from '../services/profile.service';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  let router: Router;
  let authServiceMock: {
    me: ReturnType<typeof vi.fn>;
  };
  let profileServiceMock: {
    changeProfileModule: ReturnType<typeof vi.fn>;
  };
  let messageServiceMock: {
    showMessage: ReturnType<typeof vi.fn>;
  };

  const allowedModules = Object.values(AvaliableModules) as AvaliableModules[];
  const firstModule = allowedModules[0];
  const secondModule = allowedModules[1] ?? firstModule;

  const runGuard = async (
    guardFn: CanActivateChildFn,
    childRoute: Record<string, unknown> = {},
    url = `/principal/${String(firstModule).toLowerCase()}/usuarios`
  ): Promise<boolean> => {
    const state = { url } as RouterStateSnapshot;
    const result = await TestBed.runInInjectionContext(() =>
      guardFn(childRoute as unknown as ActivatedRouteSnapshot, state)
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
    profileServiceMock = {
      changeProfileModule: vi.fn(),
    };
    messageServiceMock = {
      showMessage: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
        { provide: ProfileService, useValue: profileServiceMock },
        { provide: MessageService, useValue: messageServiceMock },
      ],
    });

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  describe('checkModule', () => {
    const guard = authGuard.checkModule(allowedModules);

    it('deve negar acesso e redirecionar para / quando não há token no localStorage', async () => {
      const allowed = await runGuard(guard);

      expect(allowed).toBe(false);
      expect(router.navigate).toHaveBeenCalledWith(['/']);
      expect(authServiceMock.me).not.toHaveBeenCalled();
    });

    it('deve limpar localStorage, redirecionar para / e retornar false quando is_valid for false', async () => {
      window.localStorage.setItem('token', 'jwt-token');
      authServiceMock.me.mockReturnValue(of({ is_valid: false }));

      const allowed = await runGuard(guard);

      expect(allowed).toBe(false);
      expect(window.localStorage.length).toBe(0);
      expect(router.navigate).toHaveBeenCalledWith(['/']);
    });

    it('deve limpar localStorage, redirecionar para / e retornar false quando me() falhar', async () => {
      window.localStorage.setItem('token', 'jwt-token');
      authServiceMock.me.mockReturnValue(throwError(() => new Error('Unauthorized')));

      const allowed = await runGuard(guard);

      expect(allowed).toBe(false);
      expect(window.localStorage.length).toBe(0);
      expect(router.navigate).toHaveBeenCalledWith(['/']);
    });

    it('deve permitir acesso diretamente quando o módulo ativo pertence a allowedModules', async () => {
      window.localStorage.setItem('token', 'jwt-token');
      authServiceMock.me.mockReturnValue(
        of({
          is_valid: true,
          module: { id: 1, name: firstModule },
          valid_modules: [{ id: 1, name: firstModule }],
        })
      );

      const allowed = await runGuard(guard);

      expect(allowed).toBe(true);
      expect(profileServiceMock.changeProfileModule).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('deve realizar autocorreção trocando para módulo compatível quando o ativo não for aceito', async () => {
      window.localStorage.setItem('token', 'jwt-token');
      authServiceMock.me.mockReturnValue(
        of({
          is_valid: true,
          module: { id: 99, name: 'OUTRO_MODULO' },
          valid_modules: [
            { id: 99, name: 'OUTRO_MODULO' },
            { id: 2, name: secondModule },
          ],
        })
      );
      profileServiceMock.changeProfileModule.mockReturnValue(of({}));

      const allowed = await runGuard(guard);

      expect(profileServiceMock.changeProfileModule).toHaveBeenCalledWith(2);
      expect(allowed).toBe(true);
    });

    it('deve exibir mensagem, redirecionar para / e retornar false se changeProfileModule falhar', async () => {
      window.localStorage.setItem('token', 'jwt-token');
      authServiceMock.me.mockReturnValue(
        of({
          is_valid: true,
          module: { id: 99, name: 'OUTRO_MODULO' },
          valid_modules: [{ id: 2, name: secondModule }],
        })
      );
      profileServiceMock.changeProfileModule.mockReturnValue(
        throwError(() => new Error('Erro ao trocar módulo'))
      );

      const allowed = await runGuard(guard);

      expect(allowed).toBe(false);
      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'Erro ao inicializar o módulo do sistema.'
      );
      expect(router.navigate).toHaveBeenCalledWith(['/']);
    });

    it('deve limpar localStorage, exibir mensagem e redirecionar para / sem módulo compatível', async () => {
      window.localStorage.setItem('token', 'jwt-token');
      authServiceMock.me.mockReturnValue(
        of({
          is_valid: true,
          module: { id: 99, name: 'MODULO_A' },
          valid_modules: [{ id: 100, name: 'MODULO_B' }],
        })
      );

      const allowed = await runGuard(guard);

      expect(allowed).toBe(false);
      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'Você não possui acesso a este sistema.'
      );
      expect(window.localStorage.length).toBe(0);
      expect(router.navigate).toHaveBeenCalledWith(['/']);
    });
  });

  describe('checkAccess', () => {
    const guard = authGuard.checkAccess();
    const moduleSlug = String(firstModule).toLowerCase();

    it('deve negar acesso e redirecionar para /principal quando módulo ativo não bate com a URL', async () => {
      authServiceMock.me.mockReturnValue(
        of({
          module: { name: 'OUTRO_MODULO' },
          roles: [],
        })
      );

      const allowed = await runGuard(
        guard,
        { data: {} },
        `/principal/${moduleSlug}/usuarios?tab=1`
      );

      expect(allowed).toBe(false);
      expect(router.navigate).toHaveBeenCalledWith(['/principal']);
    });

    it('deve permitir acesso quando não há permissão exigida e o módulo corresponde à rota', async () => {
      authServiceMock.me.mockReturnValue(
        of({
          module: { name: firstModule },
          roles: [],
        })
      );

      const allowed = await runGuard(
        guard,
        { data: {} },
        `/principal/${moduleSlug}/dashboard`
      );

      expect(allowed).toBe(true);
    });

    it('deve permitir acesso com permissão sem prefixo ou com prefixo do módulo', async () => {
      authServiceMock.me.mockReturnValue(
        of({
          module: { name: firstModule },
          roles: [
            {
              permissions: [{ name: `${moduleSlug}/usuário listar` }],
            },
          ],
        })
      );

      const allowed = await runGuard(
        guard,
        { data: { permission: 'usuário listar' } },
        `/principal/${moduleSlug}/usuarios`
      );

      expect(allowed).toBe(true);
    });

    it('deve negar acesso, exibir mensagem e redirecionar para a base do módulo sem permissão', async () => {
      authServiceMock.me.mockReturnValue(
        of({
          module: { name: firstModule },
          roles: [{ permissions: [{ name: 'outro.permissao' }] }],
        })
      );

      const allowed = await runGuard(
        guard,
        {
          data: { permissions: ['usuário excluir'] },
          parent: { data: { module: moduleSlug } },
        },
        `/principal/${moduleSlug}/usuarios/excluir`
      );

      expect(allowed).toBe(false);
      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'Você não tem permissão para acessar esta funcionalidade.'
      );
      expect(router.navigate).toHaveBeenCalledWith([`/principal/${moduleSlug}`]);
    });

    it('deve redirecionar para /principal e retornar false quando me() falhar', async () => {
      authServiceMock.me.mockReturnValue(throwError(() => new Error('Erro')));

      const allowed = await runGuard(
        guard,
        { data: {} },
        `/principal/${moduleSlug}/usuarios`
      );

      expect(allowed).toBe(false);
      expect(router.navigate).toHaveBeenCalledWith(['/principal']);
    });
  });
});