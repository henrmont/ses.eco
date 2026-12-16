import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideEnvironmentNgxMask } from 'ngx-mask';
import 'moment/locale/pt-br';

import { routes } from './app.routes';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { MAT_DATE_LOCALE, MatDateFormats } from '@angular/material/core';
import { provideMomentDateAdapter } from '@angular/material-moment-adapter';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';

// Dados de locale do Angular (DatePipe, CurrencyPipe etc. em pt-BR).
// Se isso já é feito no main.ts, pode remover daqui.
registerLocaleData(localePt, 'pt-BR');

export const MY_DATE_FORMATS: MatDateFormats = {
  parse: {
    dateInput: 'DD/MM/YYYY',
  },
  display: {
    dateInput: 'DD/MM/YYYY',
    monthYearLabel: 'MMMM YYYY',
    dateA11yLabel: 'LL',
    monthYearA11yLabel: 'MMMM YYYY',
  },
};

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    // Locale do moment (nomes de meses/dias, semana começando na segunda).
    { provide: MAT_DATE_LOCALE, useValue: 'pt-br' },
    // Registra DateAdapter (Moment), MAT_DATE_FORMATS e as opções do adapter de uma vez.
    // strict: true → só aceita exatamente DD/MM/AAAA ao digitar.
    provideMomentDateAdapter(MY_DATE_FORMATS, { strict: true }),
    provideEnvironmentNgxMask(),
    provideCharts(withDefaultRegisterables()),
  ]
};
