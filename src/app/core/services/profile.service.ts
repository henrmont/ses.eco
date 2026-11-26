// core/services/profile.service.ts
import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiCoreUrl;

  // ==========================================
  // Atualizações de Perfil (PATCH)
  // ==========================================
  changeProfileImage(data: any): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/change/profile/image`, data);
  }

  changeProfileInfo(data: any): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/change/profile/info`, data);
  }

  changeProfileModule(id: any): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/change/profile/module/${id}`, null);
  }
}