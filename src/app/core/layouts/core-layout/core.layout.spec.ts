// src/app/core/layouts/core-layout/core.layout.spec.ts
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';

import { ChangeProfileImageComponent } from '../../components/change-profile-image/change-profile-image.component';
import { ChangeProfileInfoComponent } from '../../components/change-profile-info/change-profile-info.component';
import { ChangeProfileModuleComponent } from '../../components/change-profile-module/change-profile-module.component';
import { AvaliableModules } from '../../enums/avaliable-modules';
import { User } from '../../models/user.model';
import { AuthService } from '../../services/auth.service';
import { CoreLayout } from './core.layout';

describe('CoreLayout', () => {
  let component: CoreLayout;
  let fixture: ComponentFixture<CoreLayout>;

  const enumEntries = Object.entries(AvaliableModules);
  const [firstModuleKey, firstModuleValue] = enumEntries[0] as [string, string];

  const currentUserState = signal<User | null>(null);

  let authServiceMock: {
    currentUser: typeof currentUserState;
    logout: ReturnType<typeof vi.fn>;
    setCurrentUser: ReturnType<typeof vi.fn>;
  };
  let dialogMock: {
    open: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    currentUserState.set({
      id: 1,
      name: 'Maria Silva',
      email: 'maria@ses.mt.gov.br',
      image: 'initial-image.png',
      module: {
        id: 10,
        name: firstModuleValue,
        description: 'Módulo do sistema',
        url: '/principal',
        icon: 'dashboard',
      },
    } as unknown as User);

    authServiceMock = {
      currentUser: currentUserState,
      logout: vi.fn().mockReturnValue(of(void 0)),
      setCurrentUser: vi.fn(),
    };

    dialogMock = {
      open: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [CoreLayout],
      providers: [
        provideRouter([]),
        { provide: 'AnimationModuleType', useValue: 'NoopAnimations' },
        { provide: AuthService, useValue: authServiceMock },
      ],
    })
      .overrideProvider(MatDialog, { useValue: dialogMock })
      .compileComponents();

    fixture = TestBed.createComponent(CoreLayout);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component['currentUser']()?.name).toBe('Maria Silva');
  });

  describe('Estado Reativo (module e moduleKey)', () => {
    it('deve extrair o módulo de objeto e resolver moduleKey pelo enum', () => {
      expect(component['module']()).toBe(firstModuleValue);
      expect(component['moduleKey']()).toBe(firstModuleKey);
    });

    it('deve suportar módulo como string direta e fallback em maiúsculo fora do enum', () => {
      currentUserState.set({
        id: 2,
        name: 'João',
        email: 'joao@ses.mt.gov.br',
        module: 'modulo_customizado',
      } as unknown as User);
      fixture.detectChanges();

      expect(component['module']()).toBe('modulo_customizado');
      expect(component['moduleKey']()).toBe('MODULO_CUSTOMIZADO');
    });

    it('deve retornar undefined para module e moduleKey quando não houver módulo', () => {
      currentUserState.set({
        id: 3,
        name: 'Ana',
        email: 'ana@ses.mt.gov.br',
      } as unknown as User);
      fixture.detectChanges();

      expect(component['module']()).toBeUndefined();
      expect(component['moduleKey']()).toBeUndefined();
    });
  });

  describe('Ações de Perfil e Sessão', () => {
    it('deve chamar authService.logout() ao executar logout', () => {
      const logoutSubject$ = new Subject<void>();
      authServiceMock.logout.mockReturnValue(logoutSubject$);

      try {
        vi.spyOn(window.location, 'reload').mockImplementation(() => {});
      } catch {
        // Ignora se o JSDOM bloquear espionagem direta de reload
      }

      component['logout']();
      expect(authServiceMock.logout).toHaveBeenCalledTimes(1);

      logoutSubject$.complete();
    });

    it('deve abrir ChangeProfileModuleComponent com o usuário atual', () => {
      component['changeProfileModule']();

      expect(dialogMock.open).toHaveBeenCalledWith(
        ChangeProfileModuleComponent,
        expect.objectContaining({
          width: '300px',
          disableClose: true,
          autoFocus: false,
          data: { user: component['currentUser']() },
        })
      );
    });

    it('deve executar openAboutBox sem erros', () => {
      expect(() => component['openAboutBox']()).not.toThrow();
    });

    it('deve abrir ChangeProfileImageComponent em onFileSelected quando houver arquivo', () => {
      dialogMock.open.mockReturnValue({
        afterClosed: () => of(undefined),
      });

      const file = new File(['conteudo'], 'foto.png', { type: 'image/png' });
      const fakeEvent = {
        target: { files: [file] },
      } as unknown as Event;

      component['onFileSelected'](fakeEvent);

      expect(dialogMock.open).toHaveBeenCalledWith(
        ChangeProfileImageComponent,
        expect.objectContaining({
          disableClose: true,
          autoFocus: false,
          data: {
            user: component['currentUser'](),
            event: fakeEvent,
          },
        })
      );
    });

    it('não deve abrir dialog em onFileSelected quando não houver arquivos', () => {
      const emptyEvent = {
        target: { files: [] },
      } as unknown as Event;

      component['onFileSelected'](emptyEvent);
      expect(dialogMock.open).not.toHaveBeenCalled();
    });

    it('deve atualizar a imagem do usuário no AuthService quando o modal retornar base64', () => {
      dialogMock.open.mockReturnValue({
        afterClosed: () => of('data:image/png;base64,NOVA_IMAGEM'),
      });

      const fakeEvent = new Event('change');
      component['changeProfileImage'](fakeEvent);

      expect(authServiceMock.setCurrentUser).toHaveBeenCalledWith({
        ...component['currentUser'](),
        image: 'data:image/png;base64,NOVA_IMAGEM',
      });
    });

    it('deve abrir ChangeProfileInfoComponent e atualizar o nome do usuário ao fechar com valor', () => {
      dialogMock.open.mockReturnValue({
        afterClosed: () => of({ value: 'Maria Silva Atualizada' }),
      });

      component['changeProfileInfo']();

      expect(dialogMock.open).toHaveBeenCalledWith(
        ChangeProfileInfoComponent,
        expect.objectContaining({
          width: '400px',
          disableClose: true,
          autoFocus: false,
          data: { user: component['currentUser']() },
        })
      );
      expect(authServiceMock.setCurrentUser).toHaveBeenCalledWith({
        ...component['currentUser'](),
        name: 'Maria Silva Atualizada',
      });
    });
  });
});