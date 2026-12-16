import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, shareReplay } from 'rxjs';

export interface IbgeMunicipality {
  id: number;
  nome: string;
  uf: string;
}

/** Formato "nivelado" da API de localidades do IBGE (objeto plano, sem aninhamento). */
interface IbgeMunicipioNivelado {
  'municipio-id': number;
  'municipio-nome': string;
  'UF-sigla': string;
}

@Injectable({ providedIn: 'root' })
export class IbgeService {
  private readonly http = inject(HttpClient);
  private readonly municipiosUrl =
    'https://servicodados.ibge.gov.br/api/v1/localidades/municipios';

  /**
   * Lista de municípios (~5.570) carregada uma única vez por sessão e reaproveitada
   * por todos os componentes. Em caso de erro o cache é descartado e a próxima
   * inscrição tenta de novo.
   */
  private readonly municipalities$: Observable<IbgeMunicipality[]> = this.http
    .get<IbgeMunicipioNivelado[]>(this.municipiosUrl, { params: { view: 'nivelado' } })
    .pipe(
      map((list) =>
        list
          .map((m) => ({ id: m['municipio-id'], nome: m['municipio-nome'], uf: m['UF-sigla'] }))
          .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
      ),
      shareReplay({ bufferSize: 1, refCount: false })
    );

  getMunicipalities(): Observable<IbgeMunicipality[]> {
    return this.municipalities$;
  }
}