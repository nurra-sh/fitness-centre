import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, NonNullableFormBuilder, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { PasswordModule } from 'primeng/password';
import { RolesIdEnum } from '../../modules/auth/types/auth.types';
import { AuthApi } from '../../modules/auth/services/auth-api';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-login-page',
  imports: [CardModule, ButtonModule, InputTextModule, ButtonModule, MessageModule, PasswordModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login-page.html',
  styleUrl: './login-page.scss',
})
export class LoginPage {
  private readonly router = inject(Router)
  private readonly formBuilder = inject(NonNullableFormBuilder)
  private readonly authApi = inject(AuthApi)
  private readonly loadingSignal = signal<boolean>(false)

  readonly loading = this.loadingSignal.asReadonly()

  readonly loginForm = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  })

  onSubmit() {
    if (this.loginForm.invalid) {
      return;
    }

    this.loadingSignal.set(true)
    this.authApi.login(this.loginForm.getRawValue())
      .pipe(finalize(() => this.loadingSignal.set(false)))
      .subscribe({
        next: (response) => {
          const user = response.user
          let target = '/'
          if (user?.mustChangePassword) {
            target = '/change-password' // временный пароль от админа: сначала смена пароля
          } else if (user?.roleId === RolesIdEnum.ADMIN) {
            target = '/admin/dashboard' // админа сразу в панель
          } else if (user?.roleId === RolesIdEnum.TRAINER) {
            target = '/trainer' // тренера сразу к его занятиям
          }
          this.router.navigateByUrl(target)
        }
      })
  }
}