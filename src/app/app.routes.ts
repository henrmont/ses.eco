import { Routes } from '@angular/router';
import { IndexLayout } from './core/layouts/index-layout/index.layout';
import { loggedGuard } from './core/guards/logged.guard';
import { CoreLayout } from './core/layouts/core-layout/core.layout';
import { authGuard } from './core/guards/auth.guard';
import { AvaliableModules } from './core/enums/avaliable-modules';
import { tfdGuard } from './tfd/guards/tfd.guard';
import { datasusGuard } from './datasus/guards/datasus.guard';
import { sislicGuard } from './sislic/guards/sislic.guard';
import { homecareGuard } from './homecare/guards/homecare.guard';

// app.routes.ts
export const routes: Routes = [
    {
        path: '',
        component: IndexLayout,
        canActivateChild: [loggedGuard],
        children: [
            {
                path: '',
                loadComponent: () => import('./core/pages/login-page/login.page').then( m => m.LoginPage)
            },
            {
                path: 'recuperar-senha',
                loadComponent: () => import('./core/pages/forgot-password-page/forgot-password.page').then( m => m.ForgotPasswordPage)
            },
            {
                path: 'resetar-senha/:token',
                loadComponent: () => import('./core/pages/reset-password-page/reset-password.page').then( m => m.ResetPasswordPage)
            },
        ]
    },
    {
        path: 'principal',
        component: CoreLayout,
        canActivateChild: [authGuard.checkModule(Object.values(AvaliableModules) as AvaliableModules[])],
        children: [
            // ==========================================
            // ENTRADA: redireciona para o módulo ativo do usuário
            // (/principal -> /principal/tfd, /principal/datasus, ...)
            // ==========================================
            {
                path: '',
                pathMatch: 'full',
                canActivate: [authGuard.redirectToModule()],
                children: [] // rota "vazia": existe só para o guard redirecionar
            },
            {
                path: 'dashboard',
                loadComponent: () => import('./core/pages/dashboard-page/dashboard-page').then( m => m.DashboardPage)
            },

            // ==========================================
            // MÓDULO TFD (Estruturado em 2 níveis)
            // ==========================================

            // /principal/tfd -> dashboard do TFD, SEM o TfdLayout (só o CoreLayout)
            // Precisa vir ANTES da rota 'tfd' com layout: o Angular usa a primeira que casar.
            {
                path: 'tfd',
                pathMatch: 'full',
                loadComponent: () => import('./tfd/pages/dashboard-page/dashboard.page').then(m => m.DashboardPage),
                data: { module: 'tfd' },
                canActivate: [tfdGuard, authGuard.checkAccess()],
            },

            // /principal/tfd/... -> demais páginas, dentro do TfdLayout
            {
                path: 'tfd',
                loadComponent: () => import('./tfd/layout/tfd.layout').then(m => m.TfdLayout),
                data: { module: 'tfd' },
                canActivate: [tfdGuard],
                canActivateChild: [authGuard.checkAccess()],
                loadChildren: () => import('./tfd/routes/tfd.routes').then(m => m.tfdRoutes)
            },

            // ==========================================
            // MÓDULO DATASUS (Estruturado em 2 níveis)
            // ==========================================

            // /principal/datasus -> dashboard do DATASUS, SEM o DatasusLayout (só o CoreLayout)
            {
                path: 'datasus',
                pathMatch: 'full',
                loadComponent: () => import('./datasus/pages/dashboard-page/dashboard.page').then(m => m.DashboardPage),
                data: { module: 'datasus' },
                canActivate: [datasusGuard, authGuard.checkAccess()],
            },

            // /principal/datasus/... -> demais páginas, dentro do DatasusLayout
            {
                path: 'datasus',
                loadComponent: () => import('./datasus/layout/datasus.layout').then(m => m.DatasusLayout),
                data: { module: 'datasus' },
                canActivate: [datasusGuard],
                canActivateChild: [authGuard.checkAccess()],
                loadChildren: () => import('./datasus/routes/datasus.routes').then(m => m.datasusRoutes)
            },

            // ==========================================
            // MÓDULO SISLIC (Estruturado em 2 níveis)
            // ==========================================

            // /principal/sislic -> dashboard do SISLIC, SEM o SislicLayout (só o CoreLayout)
            {
                path: 'sislic',
                pathMatch: 'full',
                loadComponent: () => import('./sislic/pages/dashboard-page/dashboard.page').then(m => m.DashboardPage),
                data: { module: 'sislic' },
                canActivate: [sislicGuard, authGuard.checkAccess()],
            },

            // /principal/sislic/... -> demais páginas, dentro do SislicLayout
            {
                path: 'sislic',
                loadComponent: () => import('./sislic/layout/sislic.layout').then(m => m.SislicLayout),
                data: { module: 'sislic' },
                canActivate: [sislicGuard],
                canActivateChild: [authGuard.checkAccess()],
                loadChildren: () => import('./sislic/routes/sislic.routes').then(m => m.sislicRoutes)
            },

            // ==========================================
            // MÓDULO HOMECARE (Estruturado em 2 níveis)
            // ==========================================

            // /principal/homecare -> dashboard do HOMECARE, SEM o HomecareLayout (só o CoreLayout)
            {
                path: 'homecare',
                pathMatch: 'full',
                loadComponent: () => import('./homecare/pages/dashboard-page/dashboard.page').then(m => m.DashboardPage),
                data: { module: 'homecare' },
                canActivate: [homecareGuard, authGuard.checkAccess()],
            },

            // /principal/homecare/... -> demais páginas, dentro do HomecareLayout
            {
                path: 'homecare',
                loadComponent: () => import('./homecare/layout/homecare.layout').then(m => m.HomecareLayout),
                data: { module: 'homecare' },
                canActivate: [homecareGuard],
                canActivateChild: [authGuard.checkAccess()],
                loadChildren: () => import('./homecare/routes/homecare.routes').then(m => m.homecareRoutes)
            },

            // URL desconhecida dentro de /principal volta para a entrada,
            // que leva o usuário ao módulo ativo
            {
                path: '**',
                redirectTo: ''
            }
        ]
    },
    {
        path: '**',
        redirectTo: 'principal',
        pathMatch: 'full'
    }
];