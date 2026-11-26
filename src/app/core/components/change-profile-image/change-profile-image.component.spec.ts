// core/components/change-profile-image/change-profile-image.component.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';
import { ImageCroppedEvent, LoadedImage } from 'ngx-image-cropper';

import { ChangeProfileImageComponent } from './change-profile-image.component';
import { MessageService } from '../../services/message.service';
import { ProfileService } from '../../services/profile.service';

describe('ChangeProfileImageComponent', () => {
  let component: ChangeProfileImageComponent;
  let fixture: ComponentFixture<ChangeProfileImageComponent>;

  let profileServiceMock: {
    changeProfileImage: ReturnType<typeof vi.fn>;
  };
  let messageServiceMock: {
    showMessage: ReturnType<typeof vi.fn>;
  };
  let dialogRefMock: {
    close: ReturnType<typeof vi.fn>;
  };

  const mockEvent = { target: { files: [] } } as unknown as Event;
  const mockDialogData = {
    user: { id: 42, name: 'Maria Silva' },
    event: mockEvent,
  };
  const mockBase64Image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

  beforeEach(async () => {
    profileServiceMock = {
      changeProfileImage: vi.fn(),
    };

    messageServiceMock = {
      showMessage: vi.fn(),
    };

    dialogRefMock = {
      close: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ChangeProfileImageComponent],
      providers: [
        { provide: 'AnimationModuleType', useValue: 'NoopAnimations' },
        { provide: ProfileService, useValue: profileServiceMock },
        { provide: MessageService, useValue: messageServiceMock },
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: mockDialogData },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ChangeProfileImageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component['isSubmitting']()).toBe(false);
    expect(component['imageChangedEvent']).toBe(mockEvent);
  });

  describe('Inicialização e Eventos do Cropper', () => {
    it('deve inicializar o formulário com o id do usuário e image nula/inválido', () => {
      const form = component['changeProfileImageForm'];
      expect(form.controls.id.value).toBe(42);
      expect(form.controls.image.value).toBeNull();
      expect(form.invalid).toBe(true);
    });

    it('deve atualizar o campo image e marcar o formulário como dirty ao recortar a imagem', () => {
      const cropEvent = { base64: mockBase64Image } as ImageCroppedEvent;

      component['imageCropped'](cropEvent);

      const form = component['changeProfileImageForm'];
      expect(form.controls.image.value).toBe(mockBase64Image);
      expect(form.dirty).toBe(true);
      expect(form.valid).toBe(true);
    });

    it('não deve alterar o valor da imagem se o evento de recorte não possuir base64', () => {
      component['imageCropped']({} as ImageCroppedEvent);

      expect(component['changeProfileImageForm'].controls.image.value).toBeNull();
    });

    it('deve executar os callbacks de carregamento e prontidão do cropper sem erros', () => {
      expect(() => component['imageLoaded']({} as LoadedImage)).not.toThrow();
      expect(() => component['cropperReady']()).not.toThrow();
    });

    it('deve exibir mensagem de erro ao falhar no carregamento da imagem', () => {
      component['loadImageFailed']();

      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'Falha ao carregar a imagem selecionada.'
      );
    });
  });

  describe('Submissão do Formulário (onSubmit)', () => {
    it('não deve chamar o serviço se o formulário estiver inválido e deve marcar campos como tocados', () => {
      component['onSubmit']();

      expect(profileServiceMock.changeProfileImage).not.toHaveBeenCalled();
      expect(component['isSubmitting']()).toBe(false);
      expect(component['changeProfileImageForm'].touched).toBe(true);
    });

    it('deve atualizar a imagem com sucesso, exibir mensagem e fechar o dialog retornando o base64', () => {
      component['changeProfileImageForm'].patchValue({ image: mockBase64Image });
      profileServiceMock.changeProfileImage.mockReturnValue(
        of({ message: 'Foto atualizada!' })
      );

      component['onSubmit']();
      fixture.detectChanges();

      expect(profileServiceMock.changeProfileImage).toHaveBeenCalledWith({
        id: 42,
        image: mockBase64Image,
      });
      expect(messageServiceMock.showMessage).toHaveBeenCalledWith('Foto atualizada!');
      expect(dialogRefMock.close).toHaveBeenCalledWith(mockBase64Image);
      expect(component['isSubmitting']()).toBe(false);
      expect(component['changeProfileImageForm'].disabled).toBe(false);
    });

    it('deve usar mensagem padrão de sucesso quando a resposta não trouxer message', () => {
      component['changeProfileImageForm'].patchValue({ image: mockBase64Image });
      profileServiceMock.changeProfileImage.mockReturnValue(of({}));

      component['onSubmit']();
      fixture.detectChanges();

      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'Imagem do perfil atualizada com sucesso!'
      );
      expect(dialogRefMock.close).toHaveBeenCalledWith(mockBase64Image);
    });

    it('deve exibir a mensagem de erro retornada pelo backend e reverter o estado de envio', () => {
      component['changeProfileImageForm'].patchValue({ image: mockBase64Image });
      profileServiceMock.changeProfileImage.mockReturnValue(
        throwError(() => ({ error: { message: 'Formato de imagem inválido.' } }))
      );

      component['onSubmit']();
      fixture.detectChanges();

      expect(messageServiceMock.showMessage).toHaveBeenCalledWith('Formato de imagem inválido.');
      expect(dialogRefMock.close).not.toHaveBeenCalled();
      expect(component['isSubmitting']()).toBe(false);
      expect(component['changeProfileImageForm'].disabled).toBe(false);
    });

    it('deve exibir mensagem de fallback quando o erro não possuir message explícita', () => {
      component['changeProfileImageForm'].patchValue({ image: mockBase64Image });
      profileServiceMock.changeProfileImage.mockReturnValue(
        throwError(() => new Error('Erro de rede'))
      );

      component['onSubmit']();
      fixture.detectChanges();

      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'Erro ao atualizar a imagem do perfil.'
      );
      expect(dialogRefMock.close).not.toHaveBeenCalled();
      expect(component['isSubmitting']()).toBe(false);
    });
  });
});