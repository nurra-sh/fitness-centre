import { inject, Injectable } from '@angular/core';
import { ConfirmationService } from 'primeng/api';

/** Окно «Да / Нет» в стиле сайта вместо серого confirm() браузера */
@Injectable({
  providedIn: 'root',
})
export class Confirm {
  private readonly confirmation = inject(ConfirmationService);

  /** Спрашивает и ждёт ответа: true = «Да», false = «Нет» или окно закрыли */
  ask(message: string, header = 'Подтверждение'): Promise<boolean> {
    return new Promise((resolve) => {
      this.confirmation.confirm({
        header,
        message,
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: 'Да',
        rejectLabel: 'Нет',
        rejectButtonProps: { severity: 'secondary', outlined: true },
        accept: () => resolve(true),
        reject: () => resolve(false),
      });
    });
  }
}
