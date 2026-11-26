// core/components/reset-password/reset-password.component.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { MessageService } from '../../services/message.service';
import { ResetPasswordComponent } from './reset-password.component';

describe('ResetPasswordComponent', () => {
  let component: ResetPasswordComponent;
  let fixture: ComponentFixture<ResetPasswordComponent>;
  let router: Router;

  let authServiceMock: {
    resetPassword: ReturnType<typeof vi.fn>;
  };
  let messageServiceMock: {
    showMessage: ReturnType<typeof vi.fn>;
  };

  let paramMapValue: Record<string, string>;
  let queryParamMapValue: Record<string, string>;

  const createComponentWithParams = async (
    params: Record<string, string> = { token: 'valid-token-123' },
    queryParams: Record<string, string> = { email: 'usuario@ses.mt.gov.br' }
  ) => {
    paramMapValue = params;
    queryParamMapValue = queryParams;

    authServiceMock = {
      resetPassword: vi.fn(),
    };

    messageServiceMock = {
      showMessage: vi.fn(),
    };

    TestBed.resetTestingModule();

    await TestBed.configureTestingModule({
      imports: [ResetPasswordComponent],
      providers: [
        provideRouter([]),
        { provide: 'AnimationModuleType', useValue: 'NoopAnimations' },
        { provide: AuthService, useValue: authServiceMock },
        { provide: MessageService, useValue: messageServiceMock },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              get paramMap() {
                return convertToParamMap(paramMapValue);
              },
              get queryParamMap() {
                return convertToParamMap(queryParamMapValue);
              },
            },
          },
        },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(ResetPasswordComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await createComponentWithParams();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component['resetPasswordForm']).toBeDefined();
    expect(component['isSubmitting']()).toBe(false);
    expect(component['hidePassword']()).toBe(true);
    expect(component['hideConfirmPassword']()).toBe(true);
    expect(messageServiceMock.showMessage).not.toHaveBeenCalled();
  });

  describe('Parâmetros da Rota', () => {
    it('deve exibir aviso ao iniciar quando token ou e-mail estiverem ausentes', async () => {
      await createComponentWithParams({}, {});

      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'Parâmetros inválidos. Verifique o link recebido por e-mail.'
      );
    });

    it('deve bloquear envio e exibir aviso se o formulário for válido mas token ou e-mail faltarem', async () => {
      await createComponentWithParams({ token: 'only-token' }, {});
      messageServiceMock.showMessage.mockClear();

      component['resetPasswordForm'].setValue({
        password: 'nova-senha-123',
        password_confirmation: 'nova-senha-123',
      });

      component['onSubmit']();

      expect(authServiceMock.resetPassword).not.toHaveBeenCalled();
      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'Token ou e-mail de redefinição ausente. Solicite uma nova recuperação.'
      );
      expect(component['isSubmitting']()).toBe(false);
    });
  });

  describe('Visibilidade das Senhas', () => {
    it('deve alternar hidePassword e hideConfirmPassword independentemente', () => {
      expect(component['hidePassword']()).toBe(true);
      component['togglePasswordVisibility']();
      expect(component['hidePassword']()).toBe(false);

      expect(component['hideConfirmPassword']()).toBe(true);
      component['toggleConfirmPasswordVisibility']();
      expect(component['hideConfirmPassword']()).toBe(false);
    });
  });

  describe('Validação do Formulário', () => {
    it('deve validar senha obrigatória e tamanho mínimo de 8 caracteres', () => {
      const passwordControl = component['resetPasswordForm'].controls.password;

      passwordControl.setValue('');
      passwordControl.markAsTouched();
      expect(passwordControl.invalid).toBe(true);
      expect(passwordControl.hasError('required')).toBe(true);

      passwordControl.setValue('1234567');
      expect(passwordControl.invalid).toBe(true);
      expect(passwordControl.hasError('minlength')).toBe(true);
    });

    it('deve validar confirmação obrigatória e divergência entre senhas', () => {
      const { password, password_confirmation } = component['resetPasswordForm'].controls;

      password_confirmation.setValue('');
      password_confirmation.markAsTouched();
      expect(password_confirmation.hasError('required')).toBe(true);

      password.setValue('senha-valida-123');
      password_confirmation.setValue('outra-senha-123');
      expect(password_confirmation.hasError('passwordMismatch')).toBe(true);
    });

    it('não deve chamar o serviço e deve marcar controles como tocados quando formulário é inválido', () => {
      const { password, password_confirmation } = component['resetPasswordForm'].controls;
      password.setValue('123');
      password_confirmation.setValue('456');

      component['onSubmit']();

      expect(authServiceMock.resetPassword).not.toHaveBeenCalled();
      expect(password.touched).toBe(true);
      expect(password_confirmation.touched).toBe(true);
      expect(component['isSubmitting']()).toBe(false);
    });
  });

  describe('Redefinição de Senha (onSubmit)', () => {
    it('deve redefinir senha com sucesso usando mensagem da API, exibir snackbar e navegar para /login', () => {
      authServiceMock.resetPassword.mockReturnValue(
        of({ message: 'Senha atualizada com sucesso!' })
      );

      component['resetPasswordForm'].setValue({
        password: 'nova-senha-123',
        password_confirmation: 'nova-senha-123',
      });

      component['onSubmit']();
      fixture.detectChanges();

      expect(authServiceMock.resetPassword).toHaveBeenCalledWith({
        token: 'valid-token-123',
        email: 'usuario@ses.mt.gov.br',
        password: 'nova-senha-123',
        password_confirmation: 'nova-senha-123',
      });
      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'Senha atualizada com sucesso!'
      );
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
      expect(component['isSubmitting']()).toBe(false);
      expect(component['resetPasswordForm'].enabled).toBe(true);
    });

    it('deve usar mensagem padrão quando a resposta da API não trouxer message', () => {
      authServiceMock.resetPassword.mockReturnValue(of({}));

      component['resetPasswordForm'].setValue({
        password: 'nova-senha-123',
        password_confirmation: 'nova-senha-123',
      });

      component['onSubmit']();
      fixture.detectChanges();

      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'Senha redefinida com sucesso!'
      );
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
      expect(component['isSubmitting']()).toBe(false);
      expect(component['resetPasswordForm'].enabled).toBe(true);
    });

    it('deve exibir mensagem de erro do backend e reabilitar o formulário em caso de falha', () => {
      authServiceMock.resetPassword.mockReturnValue(
        throwError(() => ({ error: { message: 'Token inválido ou expirado.' } }))
      );

      component['resetPasswordForm'].setValue({
        password: 'nova-senha-123',
        password_confirmation: 'nova-senha-123',
      });

      component['onSubmit']();
      fixture.detectChanges();

      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'Token inválido ou expirado.'
      );
      expect(router.navigate).not.toHaveBeenCalled();
      expect(component['isSubmitting']()).toBe(false);
      expect(component['resetPasswordForm'].enabled).toBe(true);
    });

    it('deve exibir mensagem de fallback quando o erro não trouxer message explícita', () => {
      authServiceMock.resetPassword.mockReturnValue(
        throwError(() => new Error('Erro de rede'))
      );

      component['resetPasswordForm'].setValue({
        password: 'nova-senha-123',
        password_confirmation: 'nova-senha-123',
      });

      component['onSubmit']();
      fixture.detectChanges();

      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'Ocorreu um erro ao redefinir sua senha. O link pode ter expirado.'
      );
      expect(router.navigate).not.toHaveBeenCalled();
      expect(component['isSubmitting']()).toBe(false);
      expect(component['resetPasswordForm'].enabled).toBe(true);
    });
  });
});