// core/services/storage.service.spec.ts
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { environment } from '../../../environments/environment';
import { Archive } from '../models/archive.model';
import { StorageService } from './storage.service';

describe('StorageService (Vitest)', () => {
  let service: StorageService;
  let httpMock: HttpTestingController;

  const mockArchive = {
    id: 1,
    name: 'documento_paciente.pdf',
    archive: 'documento_paciente.pdf',
  } as unknown as Archive;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        StorageService,
      ],
    });

    service = TestBed.inject(StorageService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('deve criar o serviço com sucesso', () => {
    expect(service).toBeTruthy();
  });

  describe('download', () => {
    it('deve efetuar uma requisição GET para a URL correta com módulo e ID e retornar os dados do arquivo', () => {
      const moduleName = 'pacientes';
      const archiveId = 1;
      const expectedUrl = `${environment.apiStorageUrl}/download/${moduleName}/${archiveId}`;

      service.download(moduleName, archiveId).subscribe((response) => {
        expect(response).toEqual(mockArchive);
        expect(response.id).toBe(1);
      });

      const req = httpMock.expectOne(expectedUrl);
      expect(req.request.method).toBe('GET');
      req.flush(mockArchive);
    });

    it('deve propagar o erro caso a API de download falhe', () => {
      const moduleName = 'pacientes';
      const archiveId = 999;
      const expectedUrl = `${environment.apiStorageUrl}/download/${moduleName}/${archiveId}`;

      service.download(moduleName, archiveId).subscribe({
        next: () => {
          throw new Error('Deveria ter falhado com erro 404');
        },
        error: (error) => {
          expect(error).toBeDefined();
          expect(error.status).toBe(404);
        },
      });

      const req = httpMock.expectOne(expectedUrl);
      req.flush('Arquivo não encontrado', {
        status: 404,
        statusText: 'Not Found',
      });
    });
  });
});