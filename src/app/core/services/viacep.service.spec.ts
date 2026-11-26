// core/services/viacep.service.spec.ts
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { ViacepService } from './viacep.service';

describe('ViacepService (Vitest)', () => {
  let service: ViacepService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ViacepService,
      ],
    });

    service = TestBed.inject(ViacepService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('deve criar o serviço com sucesso', () => {
    expect(service).toBeTruthy();
  });

  describe('getAddress', () => {
    it('deve buscar o endereço correspondente ao CEP informado como string com sucesso', () => {
      const mockCep = '78000000';
      const mockResponse = {
        cep: '78000-000',
        logradouro: 'Av. Historiador Rubens de Mendonça',
        bairro: 'Alvorada',
        localidade: 'Cuiabá',
        uf: 'MT',
      };

      service.getAddress(mockCep).subscribe((response) => {
        expect(response).toEqual(mockResponse);
        expect(response.localidade).toBe('Cuiabá');
        expect(response.uf).toBe('MT');
      });

      const req = httpMock.expectOne(`https://viacep.com.br/ws/${mockCep}/json/`);
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);
    });

    it('deve aceitar CEP informado como número e montar a URL corretamente', () => {
      const mockCep = 78000000;
      const mockResponse = { cep: '78000-000', localidade: 'Cuiabá', uf: 'MT' };

      service.getAddress(mockCep).subscribe((response) => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(`https://viacep.com.br/ws/${mockCep}/json/`);
      expect(req.request.method).toBe('GET');
      req.flush(mockResponse);
    });

    it('deve propagar o erro caso a API do ViaCEP falhe', () => {
      const mockCep = '00000000';

      service.getAddress(mockCep).subscribe({
        next: () => {
          throw new Error('Deveria ter falhado');
        },
        error: (error) => {
          expect(error).toBeDefined();
          expect(error.status).toBe(500);
        },
      });

      const req = httpMock.expectOne(`https://viacep.com.br/ws/${mockCep}/json/`);
      req.flush('Erro interno no servidor', {
        status: 500,
        statusText: 'Internal Server Error',
      });
    });
  });

  describe('getNaturalness', () => {
    it('deve buscar a lista de municípios do IBGE com sucesso', () => {
      const mockMunicipios = [
        { id: 5103403, nome: 'Cuiabá' },
        { id: 5108402, nome: 'Várzea Grande' },
      ];

      service.getNaturalness().subscribe((response) => {
        expect(response).toEqual(mockMunicipios);
        expect(response).toHaveLength(2);
        expect(response[0].nome).toBe('Cuiabá');
      });

      const req = httpMock.expectOne('https://servicodados.ibge.gov.br/api/v1/localidades/municipios');
      expect(req.request.method).toBe('GET');
      req.flush(mockMunicipios);
    });

    it('deve propagar o erro caso a API do IBGE falhe', () => {
      service.getNaturalness().subscribe({
        next: () => {
          throw new Error('Deveria ter falhado');
        },
        error: (error) => {
          expect(error).toBeDefined();
          expect(error.status).toBe(502);
        },
      });

      const req = httpMock.expectOne('https://servicodados.ibge.gov.br/api/v1/localidades/municipios');
      req.flush('Bad Gateway', {
        status: 502,
        statusText: 'Bad Gateway',
      });
    });
  });
});