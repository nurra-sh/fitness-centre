import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ChangePasswordBody, ChangePasswordResponse, GetMeResponse, LoginBody, LoginResponse, RegisterBody, RegisterResponse, UpdateProfileBody, UpdateProfileResponse } from '../types/auth.types'; import { environment } from '../../../../environments/environment';
import { tap } from 'rxjs';
import { MessageService } from 'primeng/api';
import { Auth } from './auth';

@Injectable({
  providedIn: 'root',
})
export class AuthApi {
  private readonly http = inject(HttpClient);
  private readonly messageService = inject(MessageService);
  private readonly authService = inject(Auth)

  login(body: LoginBody) {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, this.normalizeLoginBody(body)).pipe(
      tap((response) => {
        if (response.token) {
          this.authService.setToken(response.token)
        }
        if (response.user) {
          this.authService.setCurrentUser(response.user)
        }
        this.messageService.add({ key: 'app', severity: 'success', summary: 'Success', detail: response.message || 'Login successful' })
      })
    )
  }

  register(body: RegisterBody) {
    return this.http.post<RegisterResponse>(`${environment.apiUrl}/auth/register`, this.normalizeRegisterBody(body)).pipe(
      tap((response) => {
        this.messageService.add({ key: 'app', severity: 'success', summary: 'Success', detail: response.message || 'Registration successful' })
      })
    )
  }

  me() {
    return this.http.get<GetMeResponse>(`${environment.apiUrl}/auth/me`, {
      headers: {
        Authorization: `Bearer ${this.authService.token()}`
      }
    }).pipe(
      tap((response) => {
        this.authService.setCurrentUser(response.user)
      })
    )
  }

  changePassword(body: ChangePasswordBody) {
    return this.http.post<ChangePasswordResponse>(`${environment.apiUrl}/auth/change-password`, body).pipe(
      tap((response) => {
        // флаг mustChangePassword снят: обновляем пользователя, чтобы гварды пропустили дальше
        this.authService.setCurrentUser(response.user)
        this.messageService.add({ key: 'app', severity: 'success', summary: 'Готово', detail: response.message })
      })
    )
  }
  updateProfile(body: UpdateProfileBody) {
    return this.http.put<UpdateProfileResponse>(`${environment.apiUrl}/auth/profile`, body).pipe(
      tap((response) => {
        // новое ФИО сразу видно везде, где показывается текущий пользователь (например, меню в шапке)
        this.authService.setCurrentUser(response.user)
        this.messageService.add({ key: 'app', severity: 'success', summary: 'Готово', detail: response.message })
      })
    )
  }
  /** Выход: сервер удаляет токен, после этого им уже нельзя воспользоваться */
  logout() {
    return this.http.post<{ message: string }>(`${environment.apiUrl}/auth/logout`, {})
  }

  private normalizeLoginBody(body: LoginBody) {
    return {
      email: body.email.trim().toLowerCase(),
      password: body.password.trim(),
    }
  }

  private normalizeRegisterBody(body: RegisterBody) {
    return {
      email: body.email.trim().toLowerCase(),
      password: body.password.trim(),
      password_confirmation: body.password_confirmation.trim(),
      fullName: body.fullName.trim(),
      phone: body.phone.trim(),
    }
  }
}