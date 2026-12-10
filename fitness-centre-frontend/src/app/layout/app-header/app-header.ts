import { Component, computed, inject, signal } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { MenuModule } from 'primeng/menu';
import { MenuItem } from 'primeng/api';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Auth } from '../../modules/auth/services/auth';
import { RolesEnum } from '../../modules/auth/types/auth.types';

@Component({
  imports: [ButtonModule, MenuModule, RouterLink, RouterLinkActive],
  selector: 'app-header',
  styleUrl: './app-header.scss',
  templateUrl: './app-header.html',
})
export class AppHeader {
  private readonly router = inject(Router)
  private readonly authService = inject(Auth)
  readonly isAuthenticated = computed(() => this.authService.isAuthenticated())
  readonly isAdmin = computed(() => this.authService.hasRoles([RolesEnum.ADMIN]))
  readonly isTrainer = computed(() => this.authService.hasRoles([RolesEnum.TRAINER]))
  readonly mobileOpen = signal(false) // список ссылок на телефоне (кнопка ☰)

  // меню под кнопкой «Профиль»: сверху ФИО (обновится сразу после правки в профиле)
  readonly menuItems = computed<MenuItem[]>(() => [
    {
      label: this.authService.currentUser()?.fullName ?? '',
      items: [
        { label: 'Профиль', icon: 'pi pi-user', routerLink: '/profile' },
        { separator: true }, // полоска перед «Выйти»
        { label: 'Выйти', icon: 'pi pi-sign-out', styleClass: 'menu-logout', command: () => this.logout() },
      ],
    },
  ])
  logout() {
    this.authService.clearSession()
    this.router.navigateByUrl('/login')
  }
}