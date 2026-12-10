import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';
import { providePrimeNG } from 'primeng/config';
import Aura from '@primeuix/themes/aura';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ConfirmationService, MessageService } from 'primeng/api';
import apiRequestInterpector from './core/interceptors/api-request.interceptor';
import apiResponseInterpector from './core/interceptors/api-response.interceptor';
import { PRIMENG_RU } from './core/constants/primeng-ru.constants';
import { Auth } from './modules/auth/services/auth';
import { AuthApi } from './modules/auth/services/auth-api';
import { catchError, of } from 'rxjs';


export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' })),
    provideHttpClient(withInterceptors([apiRequestInterpector, apiResponseInterpector])),
    MessageService,
    ConfirmationService, // окна «Да / Нет» (shared/services/confirm.ts)
    // после F5: если в браузере остался токен, сначала загружаем пользователя,
    // чтобы шапка на любой странице сразу была «вошедшей» (а не «Войти»)
    provideAppInitializer(() => {
      const auth = inject(Auth);
      if (!auth.token()) {
        return;
      }
      return inject(AuthApi)
        .me()
        .pipe(catchError(() => of(auth.clearSession()))); // токен устарел: просто выходим
    }),
    providePrimeNG({
      theme: {
        preset: Aura,
        options: {
          darkModeSelector: 'dark-mode',
        }
      },
      translation: PRIMENG_RU
    })
  ]
};
