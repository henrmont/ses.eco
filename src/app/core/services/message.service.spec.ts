// core/services/message.service.spec.ts
import { TestBed } from '@angular/core/testing';
import { MatSnackBar, MatSnackBarConfig } from '@angular/material/snack-bar';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MessageService } from './message.service';

describe('MessageService', () => {
  let service: MessageService;
  let snackBarMock: { open: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    snackBarMock = {
      open: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        MessageService,
        { provide: MatSnackBar, useValue: snackBarMock },
      ],
    });

    service = TestBed.inject(MessageService);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('deve ser criado', () => {
    expect(service).toBeTruthy();
  });

  it('deve abrir o snackbar com as configurações padrão (showMessage)', () => {
    const mensagemTeste = 'Paciente salvo com sucesso!';

    service.showMessage(mensagemTeste);

    expect(snackBarMock.open).toHaveBeenCalledWith(mensagemTeste, 'Fechar', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'top',
    });
  });

  it('deve permitir sobrescrever as configurações padrão e a ação (showMessage)', () => {
    const mensagemTeste = 'Erro crítico!';
    const acaoCustomizada = 'Desfazer';
    const configCustomizada: MatSnackBarConfig = {
      duration: 5000,
      panelClass: ['error-snackbar'],
      verticalPosition: 'bottom',
    };

    service.showMessage(mensagemTeste, acaoCustomizada, configCustomizada);

    expect(snackBarMock.open).toHaveBeenCalledWith(mensagemTeste, acaoCustomizada, {
      duration: 5000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: ['error-snackbar'],
    });
  });
});