import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { TextareaModule } from 'primeng/textarea';
import { finalize } from 'rxjs';
import { Auth } from '../../modules/auth/services/auth';
import { AuthApi } from '../../modules/auth/services/auth-api';
import { RolesEnum, RolesIdEnum } from '../../modules/auth/types/auth.types';
import { formatCardNumber } from '../../modules/memberships/utils/memberships.utils';
import { phoneValidator } from '../../shared/validators/phone.validator';

// подписи ролей для строки «Роль»
const ROLE_LABELS: Record<number, string> = {
  [RolesIdEnum.USER]: 'Пользователь',
  [RolesIdEnum.TRAINER]: 'Тренер',
  [RolesIdEnum.ADMIN]: 'Администратор',
};

@Component({
  selector: 'app-profile-page',
  imports: [ReactiveFormsModule, RouterLink, ButtonModule, CardModule, InputTextModule, MessageModule, TextareaModule],
  templateUrl: './profile-page.html',
  styleUrl: './profile-page.scss',
})
export class ProfilePage {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly authApi = inject(AuthApi);
  private readonly authService = inject(Auth);

  readonly loading = signal(false);
  readonly user = this.authService.currentUser; // authGuard уже загрузил пользователя
  readonly isTrainer = computed(() => this.authService.hasRoles([RolesEnum.TRAINER]));
  readonly roleLabel = computed(() => ROLE_LABELS[this.user()?.roleId ?? 0] ?? '');
  readonly formatCardNumber = formatCardNumber;

  readonly form = this.formBuilder.group({
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    phone: ['', [Validators.required, phoneValidator]],
    bio: ['', [Validators.maxLength(300)]], // поле видно только тренеру
  });

  constructor() {
    this.fillForm();
  }

  onSubmit() {
    if (this.form.invalid || this.loading()) {
      this.form.markAllAsTouched();
      return;
    }

    const { fullName, phone, bio } = this.form.getRawValue();
    this.loading.set(true);
    this.authApi
      .updateProfile(this.isTrainer() ? { fullName, phone, bio } : { fullName, phone })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => this.fillForm(), // сервер вернул телефон в виде +7XXXXXXXXXX
      });
  }

  /** Заполняет форму данными пользователя; кнопка «Сохранить» снова неактивна до следующей правки */
  private fillForm() {
    const user = this.user();
    this.form.reset({
      fullName: user?.fullName ?? '',
      phone: user?.phone ?? '',
      bio: user?.bio ?? '',
    });
  }
}