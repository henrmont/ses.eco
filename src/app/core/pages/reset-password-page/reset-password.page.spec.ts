// src/app/core/pages/reset-password/reset-password.page.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { AuthService } from '../../services/auth.service';
import { MessageService } from '../../services/message.service';
import { ResetPasswordPage } from './reset-password.page';

describe('ResetPasswordPage', () => {
  let component: ResetPasswordPage;
  let fixture: ComponentFixture<ResetPasswordPage>;

  let authServiceMock: {
    resetPassword: ReturnType<typeof vi.fn>;
  };
  let messageServiceMock: {
    showMessage: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    authServiceMock = {
      resetPassword: vi.fn(),
    };

    messageServiceMock = {
      showMessage: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ResetPasswordPage],
      providers: [
        provideRouter([]),
        { provide: 'AnimationModuleType', useValue: 'NoopAnimations' },
        { provide: AuthService, useValue: authServiceMock },
        { provide: MessageService, useValue: messageServiceMock },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ token: 'valid-token-123' }),
              queryParamMap: convertToParamMap({ email: 'usuario@ses.mt.gov.br' }),
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ResetPasswordPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(fixture.nativeElement.querySelector('app-reset-password-component')).toBeTruthy();
    expect(messageServiceMock.showMessage).not.toHaveBeenCalled();
  });
});