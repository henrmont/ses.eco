// core/components/change-profile-info/change-profile-info.component.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';

import { ChangeProfileInfoComponent } from './change-profile-info.component';
import { MessageService } from '../../services/message.service';
import { ProfileService } from '../../services/profile.service';

describe('ChangeProfileInfoComponent', () => {
  let component: ChangeProfileInfoComponent;
  let fixture: ComponentFixture<ChangeProfileInfoComponent>;

  let profileServiceMock: {
    changeProfileInfo: ReturnType<typeof vi.fn>;
  };
  let messageServiceMock: {
    showMessage: ReturnType<typeof vi.fn>;
  };
  let dialogRefMock: {
    close: ReturnType<typeof vi.fn>;
  };
  let mockDialogData: {
    user: { id: number; name: string } | null;
  };

  beforeEach(async () => {
    mockDialogData = {
      user: { id: 10, name: 'João da Silva' },
    };

    profileServiceMock = {
      changeProfileInfo: vi.fn(),
    };

    messageServiceMock = {
      showMessage: vi.fn(),
    };

    dialogRefMock = {
      close: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ChangeProfileInfoComponent],
      providers: [
        { provide: 'AnimationModuleType', useValue: 'NoopAnimations' },
        { provide: ProfileService, useValue: profileServiceMock },
        { provide: MessageService, useValue: messageServiceMock },
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: mockDialogData },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ChangeProfileInfoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component['isSubmitting']()).toBe(false);
  });

  describe('Inicialização do Formulário', () => {
    it('deve inicializar o formulário com id e name vindos de MAT_DIALOG_DATA', () => {
      const form = component['changeProfileInfoForm'];
      expect(form.controls.id.value).toBe(10);
      expect(form.controls.name.value).toBe('João da Silva');
      expect(form.valid).toBe(true);
    });
  });

  describe('Submissão do Formulário (onSubmit)', () => {
    it('deve exibir mensagem de erro e não chamar o serviço se userId estiver ausente', () => {
      component['data'].user = null;

      component['onSubmit']();

      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'Identificador de usuário inválido.'
      );
      expect(profileServiceMock.changeProfileInfo).not.toHaveBeenCalled();
    });

    it('não deve enviar a requisição se o formulário estiver inválido e deve marcar campos como tocados', () => {
      component['changeProfileInfoForm'].controls.name.setValue('');

      component['onSubmit']();

      expect(profileServiceMock.changeProfileInfo).not.toHaveBeenCalled();
      expect(component['changeProfileInfoForm'].controls.name.touched).toBe(true);
      expect(component['isSubmitting']()).toBe(false);
    });

    it('deve atualizar as informações com sucesso, exibir mensagem e fechar o dialog com o novo nome', () => {
      component['changeProfileInfoForm'].controls.name.setValue('João Atualizado');
      profileServiceMock.changeProfileInfo.mockReturnValue(
        of({ message: 'Nome atualizado!' })
      );

      component['onSubmit']();
      fixture.detectChanges();

      expect(profileServiceMock.changeProfileInfo).toHaveBeenCalledWith({
        id: 10,
        name: 'João Atualizado',
      });
      expect(messageServiceMock.showMessage).toHaveBeenCalledWith('Nome atualizado!');
      expect(dialogRefMock.close).toHaveBeenCalledWith({ value: 'João Atualizado' });
      expect(component['isSubmitting']()).toBe(false);
      expect(component['changeProfileInfoForm'].disabled).toBe(false);
    });

    it('deve usar mensagem padrão de sucesso quando a resposta não trouxer message', () => {
      component['changeProfileInfoForm'].controls.name.setValue('João Atualizado');
      profileServiceMock.changeProfileInfo.mockReturnValue(of({}));

      component['onSubmit']();
      fixture.detectChanges();

      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'Informações do perfil atualizadas com sucesso!'
      );
      expect(dialogRefMock.close).toHaveBeenCalledWith({ value: 'João Atualizado' });
    });

    it('deve exibir a mensagem de erro retornada pelo backend e reverter o estado de envio', () => {
      component['changeProfileInfoForm'].controls.name.setValue('João Atualizado');
      profileServiceMock.changeProfileInfo.mockReturnValue(
        throwError(() => ({ error: { message: 'Nome já cadastrado.' } }))
      );

      component['onSubmit']();
      fixture.detectChanges();

      expect(messageServiceMock.showMessage).toHaveBeenCalledWith('Nome já cadastrado.');
      expect(dialogRefMock.close).not.toHaveBeenCalled();
      expect(component['isSubmitting']()).toBe(false);
      expect(component['changeProfileInfoForm'].disabled).toBe(false);
    });

    it('deve exibir mensagem de fallback quando o erro não possuir message explícita', () => {
      component['changeProfileInfoForm'].controls.name.setValue('João Atualizado');
      profileServiceMock.changeProfileInfo.mockReturnValue(
        throwError(() => new Error('Falha de rede'))
      );

      component['onSubmit']();
      fixture.detectChanges();

      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'Erro ao atualizar as informações do perfil.'
      );
      expect(dialogRefMock.close).not.toHaveBeenCalled();
      expect(component['isSubmitting']()).toBe(false);
    });
  });
});