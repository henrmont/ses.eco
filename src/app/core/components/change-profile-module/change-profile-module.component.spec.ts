// core/components/change-profile-module/change-profile-module.component.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';

import { AvaliableModules } from '../../enums/avaliable-modules';
import { MessageService } from '../../services/message.service';
import { ProfileService } from '../../services/profile.service';
import { ChangeProfileModuleComponent } from './change-profile-module.component';

describe('ChangeProfileModuleComponent', () => {
  let component: ChangeProfileModuleComponent;
  let fixture: ComponentFixture<ChangeProfileModuleComponent>;

  let profileServiceMock: {
    changeProfileModule: ReturnType<typeof vi.fn>;
  };
  let messageServiceMock: {
    showMessage: ReturnType<typeof vi.fn>;
  };
  let dialogRefMock: {
    close: ReturnType<typeof vi.fn>;
  };

  const originalLocation = window.location;
  const firstModuleName = Object.values(AvaliableModules)[0] as string;
  const secondModuleName =
    (Object.values(AvaliableModules)[1] as string) ?? firstModuleName;

  let mockDialogData: {
    user?: {
      module_id?: number | null;
      valid_modules?: Array<{ id: number; name: string }>;
    };
  };

  beforeEach(async () => {
    mockDialogData = {
      user: {
        module_id: 1,
        valid_modules: [
          { id: 1, name: firstModuleName },
          { id: 2, name: secondModuleName },
          { id: 99, name: 'Módulo Externo Não Permitido' },
        ],
      },
    };

    profileServiceMock = {
      changeProfileModule: vi.fn(),
    };

    messageServiceMock = {
      showMessage: vi.fn(),
    };

    dialogRefMock = {
      close: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ChangeProfileModuleComponent],
      providers: [
        { provide: 'AnimationModuleType', useValue: 'NoopAnimations' },
        { provide: ProfileService, useValue: profileServiceMock },
        { provide: MessageService, useValue: messageServiceMock },
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: mockDialogData },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ChangeProfileModuleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    try {
      delete (window as { location?: Location }).location;
      (window as { location: Location }).location = originalLocation;
    } catch {
      // Ignora caso o ambiente não permita reatribuir window.location
    }
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component['isSubmitting']()).toBe(false);
    expect(component['selectedModuleId']()).toBeNull();
  });

  describe('Carregamento e Verificação de Módulos', () => {
    it('deve filtrar apenas os módulos presentes em AvaliableModules', () => {
      const filtered = component['filteredModules']();
      expect(filtered.some((m) => m.name === 'Módulo Externo Não Permitido')).toBe(false);
      expect(filtered.length).toBeGreaterThan(0);
    });

    it('deve identificar corretamente o módulo atual via checkModule', () => {
      expect(component['checkModule'](1)).toBe(true);
      expect(component['checkModule'](2)).toBe(false);
    });
  });

  describe('Alteração de Módulo (changeProfileModule)', () => {
    it('não deve chamar o serviço se o módulo selecionado já for o módulo ativo', () => {
      component['changeProfileModule'](1);

      expect(profileServiceMock.changeProfileModule).not.toHaveBeenCalled();
      expect(component['isSubmitting']()).toBe(false);
    });

    it('não deve chamar o serviço se já houver uma alteração em andamento', () => {
      component['isSubmitting'].set(true);

      component['changeProfileModule'](2);

      expect(profileServiceMock.changeProfileModule).not.toHaveBeenCalled();
    });

    it('deve alterar o módulo com sucesso e fechar o dialog', () => {
      const mockLocation = { href: '' };
      try {
        delete (window as { location?: unknown }).location;
        (window as { location: { href: string } }).location = mockLocation;
      } catch {
        // Fallback caso o JSDOM bloqueie substituição de location
      }

      profileServiceMock.changeProfileModule.mockReturnValue(of({}));

      component['changeProfileModule'](2);
      fixture.detectChanges();

      expect(profileServiceMock.changeProfileModule).toHaveBeenCalledWith(2);
      expect(dialogRefMock.close).toHaveBeenCalledWith(true);
      if (window.location === (mockLocation as unknown as Location)) {
        expect(mockLocation.href).toBe('principal');
      }
      expect(component['isSubmitting']()).toBe(false);
      expect(component['selectedModuleId']()).toBeNull();
    });

    it('deve exibir a mensagem de erro do backend e reverter o estado de envio', () => {
      profileServiceMock.changeProfileModule.mockReturnValue(
        throwError(() => ({ error: { message: 'Sem permissão para este módulo.' } }))
      );

      component['changeProfileModule'](2);
      fixture.detectChanges();

      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'Sem permissão para este módulo.'
      );
      expect(dialogRefMock.close).not.toHaveBeenCalled();
      expect(component['isSubmitting']()).toBe(false);
      expect(component['selectedModuleId']()).toBeNull();
    });

    it('deve exibir mensagem de fallback quando o erro não trouxer message explícita', () => {
      profileServiceMock.changeProfileModule.mockReturnValue(
        throwError(() => new Error('Erro de rede'))
      );

      component['changeProfileModule'](2);
      fixture.detectChanges();

      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'Erro ao alterar o módulo do usuário.'
      );
      expect(dialogRefMock.close).not.toHaveBeenCalled();
      expect(component['isSubmitting']()).toBe(false);
      expect(component['selectedModuleId']()).toBeNull();
    });
  });
});