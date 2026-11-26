// core/components/login/login.component.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { MessageService } from '../../services/message.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let router: Router;

  let authServiceMock: {
    login: ReturnType<typeof vi.fn>;
  };
  let messageServiceMock: {
    showMessage: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    authServiceMock = {
      login: vi.fn(),
    };

    messageServiceMock = {
      showMessage: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        { provide: 'AnimationModuleType', useValue: 'NoopAnimations' },
        { provide: AuthService, useValue: authServiceMock },
        { provide: MessageService, useValue: messageServiceMock },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component['authForm']).toBeDefined();
    expect(component['isSubmitting']()).toBe(false);
    expect(component['hidePassword']()).toBe(true);
  });

  describe('Visibilidade da Senha', () => {
    it('deve alternar hidePassword ao chamar togglePasswordVisibility', () => {
      expect(component['hidePassword']()).toBe(true);

      component['togglePasswordVisibility']();
      expect(component['hidePassword']()).toBe(false);

      component['togglePasswordVisibility']();
      expect(component['hidePassword']()).toBe(true);
    });
  });

  describe('Validação do Formulário', () => {
    it('deve validar e-mail obrigatório e formato inválido', () => {
      const emailControl = component['authForm'].controls.email;

      emailControl.setValue('');
      emailControl.markAsTouched();
      expect(emailControl.invalid).toBe(true);
      expect(emailControl.hasError('required')).toBe(true);

      emailControl.setValue('email-invalido');
      expect(emailControl.invalid).toBe(true);
      expect(emailControl.hasError('email')).toBe(true);
    });

    it('deve validar senha obrigatória', () => {
      const passwordControl = component['authForm'].controls.password;

      passwordControl.setValue('');
      passwordControl.markAsTouched();
      expect(passwordControl.invalid).toBe(true);
      expect(passwordControl.hasError('required')).toBe(true);
    });

    it('não deve chamar login e deve marcar controles como tocados quando formulário é inválido', () => {
      const { email, password } = component['authForm'].controls;
      email.setValue('');
      password.setValue('');

      component['onAuthSubmit']();

      expect(authServiceMock.login).not.toHaveBeenCalled();
      expect(email.touched).toBe(true);
      expect(password.touched).toBe(true);
      expect(component['isSubmitting']()).toBe(false);
    });
  });

  describe('Autenticação (onAuthSubmit)', () => {
    it('deve autenticar com sucesso, navegar para /principal e reabilitar o formulário', () => {
      authServiceMock.login.mockReturnValue(of({ token: 'fake-token' }));

      component['authForm'].setValue({
        email: 'usuario@ses.mt.gov.br',
        password: 'senha-segura',
      });

      component['onAuthSubmit']();
      fixture.detectChanges();

      expect(authServiceMock.login).toHaveBeenCalledWith({
        email: 'usuario@ses.mt.gov.br',
        password: 'senha-segura',
      });
      expect(router.navigate).toHaveBeenCalledWith(['/principal']);
      expect(component['isSubmitting']()).toBe(false);
      expect(component['authForm'].enabled).toBe(true);
    });

    it('deve exibir mensagem de erro do backend e reabilitar o formulário em caso de falha', () => {
      authServiceMock.login.mockReturnValue(
        throwError(() => ({ error: { message: 'Credenciais inválidas.' } }))
      );

      component['authForm'].setValue({
        email: 'usuario@ses.mt.gov.br',
        password: 'senha-errada',
      });

      component['onAuthSubmit']();
      fixture.detectChanges();

      expect(messageServiceMock.showMessage).toHaveBeenCalledWith('Credenciais inválidas.');
      expect(router.navigate).not.toHaveBeenCalled();
      expect(component['isSubmitting']()).toBe(false);
      expect(component['authForm'].enabled).toBe(true);
    });

    it('deve exibir mensagem de fallback quando o erro não trouxer message explícita', () => {
      authServiceMock.login.mockReturnValue(
        throwError(() => new Error('Erro inesperado'))
      );

      component['authForm'].setValue({
        email: 'usuario@ses.mt.gov.br',
        password: 'senha-errada',
      });

      component['onAuthSubmit']();
      fixture.detectChanges();

      expect(messageServiceMock.showMessage).toHaveBeenCalledWith(
        'Erro ao efetuar login. Verifique suas credenciais.'
      );
      expect(router.navigate).not.toHaveBeenCalled();
      expect(component['isSubmitting']()).toBe(false);
      expect(component['authForm'].enabled).toBe(true);
    });
  });
});