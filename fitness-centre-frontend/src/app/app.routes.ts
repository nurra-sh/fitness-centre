import { Routes } from '@angular/router';
import { MainLayout } from './layout/main-layout/main-layout';
import guestGuard from './modules/auth/guards/guest.guard';
import { roleGuard } from './modules/auth/guards/role.guard';
import { RolesEnum } from './modules/auth/types/auth.types';
import { RouterOutletShell } from './layout/router-outlet-shell/router-outlet-shell';
import authGuard from './modules/auth/guards/auth.guard';
import changePasswordGuard from './modules/auth/guards/change-password.guard';

export const routes: Routes = [
    {
        path: '',
        component: MainLayout,
        children: [
            {
                path: '',
                // все страницы грузятся отдельными файлами: стартовый бандл меньше (предел 1 МБ)
                loadComponent: () => import('./pages/home-page/home-page').then((m) => m.HomePage)
            },
            {
                path: 'plans',
                loadComponent: () => import('./pages/plans-page/plans-page').then((m) => m.PlansPage)
            },
            {
                path: 'schedule',
                loadComponent: () => import('./pages/schedule-page/schedule-page').then((m) => m.SchedulePage)
            },
            {
                path: 'about',
                loadComponent: () => import('./pages/about-page/about-page').then((m) => m.AboutPage)
            },
            {
                path: 'contact',
                loadComponent: () => import('./pages/contact-page/contact-page').then((m) => m.ContactPage)
            },
            {
                path: 'my-membership',
                // отдельный файл: библиотека QR грузится только на этой странице
                loadComponent: () =>
                    import('./pages/my-membership-page/my-membership-page').then((m) => m.MyMembershipPage),
                canActivate: [authGuard]
            },
            {
                path: 'trainer',
                // кабинет тренера: тот же roleGuard, что у админки, только с ролью TRAINER
                loadComponent: () => import('./pages/trainer-page/trainer-page').then((m) => m.TrainerPage),
                canActivate: [roleGuard([RolesEnum.TRAINER])]
            },
            {
                path: 'change-password',
                loadComponent: () =>
                    import('./pages/change-password-page/change-password-page').then((m) => m.ChangePasswordPage),
                canActivate: [changePasswordGuard]
            },
            {
                path: 'profile',
                loadComponent: () => import('./pages/profile-page/profile-page').then((m) => m.ProfilePage),
                canActivate: [authGuard]
            },
            {
                path: 'login',
                loadComponent: () => import('./pages/login-page/login-page').then((m) => m.LoginPage),
                canActivate: [guestGuard]
            },
            {
                path: 'register',
                loadComponent: () => import('./pages/register-page/register-page').then((m) => m.RegisterPage),
                canActivate: [guestGuard]
            },
            {
                path: 'admin',
                component: RouterOutletShell,
                canActivate: [roleGuard([RolesEnum.ADMIN])],
                children: [
                    {
                        path: '',
                        redirectTo: 'dashboard',
                        pathMatch: 'full'
                    },
                    {
                        path: 'dashboard',
                        // админка грузится отдельным файлом только при открытии, чтобы не раздувать основной бандл
                        loadComponent: () =>
                            import('./pages/admin-dashboard-page/admin-dashboard-page').then((m) => m.AdminDashboardPage)
                    },
                    {
                        path: 'members/new',
                        loadComponent: () =>
                            import('./pages/admin-member-form-page/admin-member-form-page').then((m) => m.AdminMemberFormPage)
                    },
                    {
                        path: 'members/:id',
                        loadComponent: () =>
                            import('./pages/admin-member-page/admin-member-page').then((m) => m.AdminMemberPage)
                    },
                    {
                        path: 'schedule',
                        loadComponent: () =>
                            import('./pages/admin-schedule-page/admin-schedule-page').then((m) => m.AdminSchedulePage)
                    },
                    {
                        path: 'members/:id/edit',
                        loadComponent: () =>
                            import('./pages/admin-member-form-page/admin-member-form-page').then((m) => m.AdminMemberFormPage)
                    }

                ]
            }
        ]
    }
];
