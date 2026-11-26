// core/services/profile.service.spec.ts
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { environment } from '../../../environments/environment';
import { ProfileService } from './profile.service';

describe('ProfileService (Vitest)', () => {
  let service: ProfileService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ProfileService,
      ],
    });

    service = TestBed.inject(ProfileService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('deve ser criado', () => {
    expect(service).toBeTruthy();
  });

  it('deve atualizar a imagem de perfil via PATCH', () => {
    const formData = new FormData();
    formData.append('avatar', new Blob(['img'], { type: 'image/png' }), 'avatar.png');
    const mockResponse = { image: 'https://example.com/avatar.png' };

    service.changeProfileImage(formData).subscribe((response) => {
      expect(response).toEqual(mockResponse);
    });

    const req = httpMock.expectOne(`${environment.apiCoreUrl}/change/profile/image`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toBe(formData);
    req.flush(mockResponse);
  });

  it('deve atualizar as informações de perfil via PATCH', () => {
    const payload = { name: 'Maria Silva', email: 'maria@ses.mt.gov.br' };
    const mockResponse = { success: true, data: payload };

    service.changeProfileInfo(payload).subscribe((response) => {
      expect(response).toEqual(mockResponse);
    });

    const req = httpMock.expectOne(`${environment.apiCoreUrl}/change/profile/info`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(payload);
    req.flush(mockResponse);
  });

  it('deve alterar o módulo ativo do perfil via PATCH enviando body null', () => {
    const moduleId = 42;
    const mockResponse = { moduleId };

    service.changeProfileModule(moduleId).subscribe((response) => {
      expect(response).toEqual(mockResponse);
    });

    const req = httpMock.expectOne(`${environment.apiCoreUrl}/change/profile/module/${moduleId}`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toBeNull();
    req.flush(mockResponse);
  });
});