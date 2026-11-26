// core/components/forgot-password/forgot-password.component.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { MessageService } from '../../services/message.service';
import { ForgotPasswordComponent } from './forgot-password.component';

describe('ForgotPasswordComponent', () => {
  let component: ForgotPasswordComponent;
  let fixture: ComponentFixture<ForgotPasswordComponent>;
  let router: Router;

  let authServiceMock: {
    forgotPassword: ReturnType<typeof vi.fn>;
  };
  let messageServiceMock: {
    showMessage: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    authServiceMock = {
      forgotPassword: vi.fn(),
    };

    messageServiceMock = {
      showMessage: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ForgotPasswordComponent],
      providers: [
        provideRouter([]),
        { provide: 'AnimationModuleType', useValue: 'NoopAnimations' },
        { provide: AuthService, useValue: authServiceMock },
        { provide: MessageService, useValue: messageServiceMock },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(ForgotPasswordComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component['forgotPasswordForm']).toBeDefined();
    expect(component['isSubmitting']()).toBe(false);
  });

  describe('Validação do Formulário', () => {
    it('deve marcar o campo e-mail como obrigatório quando vazio', () => {
      const emailControl = component['forgotPasswordForm'].controls.email;
      emailControl.setValue('');
      emailControl.markAsTouched();

      expect(emailControl.invalid).toBe(true);
      expect(emailControl.hasError('required')).toBe(true);
    });

    it('deve marcar o campo e-mail como inválido quando o formato for incorreto', () => {
      const emailControl = component['forgotPasswordForm'].controls.email;
      emailControl.setValue('usuario-invalido');
      emailControl.markAsTouched();

      expect(emailControl.invalid).toBe(true);
      expect(emailControl.hasError('email')).toBe(true);
    });

    it('não deve chamar o serviço e deve marcar controles como tocados ao submeter formulário inválido', () => {
      const emailControl = component['forgotPasswordForm'].controls.email;
      emailControl.setValue('');

      component['onSubmit']();

      expect(authServiceMock.forgotPassword).not.toHaveBeenCalled();
      expect(emailControl.touched).toBe(true);
      expect(component['isSubmitting']()).toBe(false);
    });
  });

  describe('Envio de Recuperação de Senha (onSubmit)', () => {
    it('deve solicitar recuperação com sucesso usando mensagem da API, exibir snackbar e navegar para /login', () => {
      authServiceMock.forgotPassword.mockReturnValue(
        of({ message: 'E-mail de redefinição enviado!' })
      );

      component['forgotPasswordForm'].controls.email.setValue('usuario@ses.mt.gov.br');
      component['onSubmit']();
      fixture.detectChanges();

      expect(authServiceMock.forgotPassword).toHaveBeenCalledWith({
        email: 'usuario@ses.mt.gov.br',
      });
      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'E-mail de redefinição enviado!'
      );
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
      expect(component['isSubmitting']()).toBe(false);
      expect(component['forgotPasswordForm'].enabled).toBe(true);
    });

    it('deve usar mensagem padrão quando a resposta da API não trouxer message', () => {
      authServiceMock.forgotPassword.mockReturnValue(of({}));

      component['forgotPasswordForm'].controls.email.setValue('usuario@ses.mt.gov.br');
      component['onSubmit']();
      fixture.detectChanges();

      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'Link de recuperação enviado com sucesso para o seu e-mail.'
      );
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
      expect(component['isSubmitting']()).toBe(false);
      expect(component['forgotPasswordForm'].enabled).toBe(true);
    });

    it('deve exibir a mensagem de erro do backend e reabilitar o formulário em caso de falha', () => {
      authServiceMock.forgotPassword.mockReturnValue(
        throwError(() => ({ error: { message: 'E-mail não encontrado na base.' } }))
      );

      component['forgotPasswordForm'].controls.email.setValue('inexistente@ses.mt.gov.br');
      component['onSubmit']();
      fixture.detectChanges();

      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'E-mail não encontrado na base.'
      );
      expect(router.navigate).not.toHaveBeenCalled();
      expect(component['isSubmitting']()).toBe(false);
      expect(component['forgotPasswordForm'].enabled).toBe(true);
    });

    it('deve exibir mensagem de fallback quando o erro não trouxer message explícita', () => {
      authServiceMock.forgotPassword.mockReturnValue(
        throwError(() => new Error('Falha de rede'))
      );

      component['forgotPasswordForm'].controls.email.setValue('usuario@ses.mt.gov.br');
      component['onSubmit']();
      fixture.detectChanges();

      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'Ocorreu um erro ao tentar solicitar a recuperação de senha. Tente novamente.'
      );
      expect(router.navigate).not.toHaveBeenCalled();
      expect(component['isSubmitting']()).toBe(false);
      expect(component['forgotPasswordForm'].enabled).toBe(true);
    });
  });
});