import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, shareReplay } from 'rxjs';

export interface IbgeMunicipality {
  id: number;
  nome: string;
  uf: string;
  ufId: number;
  ufNome: string;
}

export interface IbgeState {
  id: number;
  sigla: string;
  nome: string;
}

/** Formato "nivelado" da API de localidades do IBGE (objeto plano, sem aninhamento). */
interface IbgeMunicipioNivelado {
  'municipio-id': number;
  'municipio-nome': string;
  'UF-id': number;
  'UF-sigla': string;
  'UF-nome': string;
}

/** Índices montados uma única vez para busca O(1) por código. */
interface IbgeIndex {
  municipalities: IbgeMunicipality[];
  byCityCode: Map<number, IbgeMunicipality>;
  /** Código de 6 dígitos (sem dígito verificador), usado pelo DATASUS/CNES. */
  byCityCode6: Map<number, IbgeMunicipality>;
  statesById: Map<number, IbgeState>;
  statesBySigla: Map<string, IbgeState>;
}

@Injectable({ providedIn: 'root' })
export class IbgeService {
  private readonly http = inject(HttpClient);
  private readonly municipiosUrl =
    'https://servicodados.ibge.gov.br/api/v1/localidades/municipios';

  /**
   * Municípios (~5.570) carregados uma única vez por sessão e reaproveitados por
   * todos os componentes, já com os índices de busca. Em caso de erro o cache é
   * descartado e a próxima inscrição tenta de novo.
   */
  private readonly index$: Observable<IbgeIndex> = this.http
    .get<IbgeMunicipioNivelado[]>(this.municipiosUrl, { params: { view: 'nivelado' } })
    .pipe(
      map((list) => this.buildIndex(list)),
      shareReplay({ bufferSize: 1, refCount: false })
    );

  getMunicipalities(): Observable<IbgeMunicipality[]> {
    return this.index$.pipe(map((index) => index.municipalities));
  }

  /**
   * Busca o município pelo código IBGE. Aceita o código completo (7 dígitos, ex.: 5103403)
   * ou o de 6 dígitos sem dígito verificador usado pelo DATASUS (ex.: 510340).
   */
  getMunicipalityByCode(cityIbgeCode: number | string | null | undefined): Observable<IbgeMunicipality | null> {
    return this.index$.pipe(map((index) => this.findMunicipality(index, cityIbgeCode)));
  }

  /** Nome do município pelo código IBGE (ou null se não encontrado). Ex.: 5103403 → "Cuiabá". */
  getMunicipalityName(cityIbgeCode: number | string | null | undefined): Observable<string | null> {
    return this.getMunicipalityByCode(cityIbgeCode).pipe(map((m) => m?.nome ?? null));
  }

  /**
   * Busca a UF pelo código numérico do IBGE (ex.: 51) ou pela sigla (ex.: "MT").
   */
  getStateByCode(stateCode: number | string | null | undefined): Observable<IbgeState | null> {
    return this.index$.pipe(map((index) => this.findState(index, stateCode)));
  }

  /** Nome da UF pelo código IBGE ou sigla (ou null se não encontrada). Ex.: 51 → "Mato Grosso". */
  getStateName(stateCode: number | string | null | undefined): Observable<string | null> {
    return this.getStateByCode(stateCode).pipe(map((s) => s?.nome ?? null));
  }

  // ==========================================
  // Auxiliares
  // ==========================================
  private buildIndex(list: IbgeMunicipioNivelado[]): IbgeIndex {
    const municipalities = list
      .map((m) => ({
        id: m['municipio-id'],
        nome: m['municipio-nome'],
        uf: m['UF-sigla'],
        ufId: m['UF-id'],
        ufNome: m['UF-nome'],
      }))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

    const byCityCode = new Map<number, IbgeMunicipality>();
    const byCityCode6 = new Map<number, IbgeMunicipality>();
    const statesById = new Map<number, IbgeState>();
    const statesBySigla = new Map<string, IbgeState>();

    for (const m of municipalities) {
      byCityCode.set(m.id, m);
      byCityCode6.set(Math.floor(m.id / 10), m);

      if (!statesById.has(m.ufId)) {
        const state: IbgeState = { id: m.ufId, sigla: m.uf, nome: m.ufNome };
        statesById.set(state.id, state);
        statesBySigla.set(state.sigla.toUpperCase(), state);
      }
    }

    return { municipalities, byCityCode, byCityCode6, statesById, statesBySigla };
  }

  private findMunicipality(
    index: IbgeIndex,
    cityIbgeCode: number | string | null | undefined
  ): IbgeMunicipality | null {
    const digits = String(cityIbgeCode ?? '').replace(/\D/g, '');
    if (!digits) {
      return null;
    }

    const code = Number(digits);
    if (digits.length === 6) {
      return index.byCityCode6.get(code) ?? null;
    }

    return index.byCityCode.get(code) ?? null;
  }

  private findState(index: IbgeIndex, stateCode: number | string | null | undefined): IbgeState | null {
    const value = String(stateCode ?? '').trim();
    if (!value) {
      return null;
    }

    if (/^\d+$/.test(value)) {
      return index.statesById.get(Number(value)) ?? null;
    }

    return index.statesBySigla.get(value.toUpperCase()) ?? null;
  }
}