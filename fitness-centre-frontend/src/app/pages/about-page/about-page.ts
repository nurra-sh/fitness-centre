import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { ScheduleApi } from '../../modules/schedule/services/schedule-api';


@Component({
  selector: 'app-about-page',
  imports: [RouterLink],
  templateUrl: './about-page.html',
  styleUrl: './about-page.scss',
})
export class AboutPage {
  // иконки: линии в квадрате 24×24, как в макете
  readonly facilities = [
    { title: 'Силовая зона', text: 'Тренажёры и снаряды для силовых тренировок.', icon: 'M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10' },
    { title: 'Кардиозона', text: 'Беговые дорожки и кардиотренажёры.', icon: 'M3 12h4l2-4 4 8 2-4h6' },
    {
      title: 'Зона для разминки',
      text: 'Просторное место для разминки и растяжки.',
      icon: 'M13.5 4.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM12 8v5l-4 6M12 13l4 6M6 10l6-2 6 2',
    },
    {
      title: 'Групповые занятия',
       text: 'Йога, функциональный тренинг, пилатес, стретчинг и зумба. Входят в абонементы на 3, 6 и 12 месяцев.',
      icon: 'M9 10a3 3 0 100-6 3 3 0 000 6zM3 19c.7-3 3-5 6-5s5.3 2 6 5M16 4.3a3 3 0 010 5.4M18 14.5c1.5.8 2.6 2.4 3 4.5',
    },
    {
      title: 'Гостевые визиты',
      text: 'Приводите друга: 1 визит в абонементе на 6 месяцев, 3 — на 12 месяцев.',
      icon: 'M10 10a3 3 0 100-6 3 3 0 000 6zM4 19c.7-3 3-5 6-5 1.4 0 2.7.4 3.7 1.2M15 18l2 2 4-4',
    },
    { title: 'Раздевалки и душевые', text: 'Для всех посетителей клуба.', icon: 'M12 3c3 4 5 6.6 5 9.6a5 5 0 01-10 0C7 9.6 9 7 12 3z' },
  ];

  readonly steps = [
    { title: 'Выберите и оплатите абонемент', text: 'Банковской картой через Stripe или через Kaspi, прямо на сайте.' },
    { title: 'Получите карту клуба', text: 'После первой оплаты в разделе «Мой абонемент» появятся номер карты и QR-код.' },
    { title: 'Покажите QR-код на ресепшене', text: 'Администратор отсканирует код или проверит карту по номеру.' },
  ];

  // заглушки: настоящие тренеры появятся вместе с ролью тренера
  readonly trainers = toSignal(inject(ScheduleApi).getTrainers().pipe(catchError(() => of([]))), { initialValue: [] });
}