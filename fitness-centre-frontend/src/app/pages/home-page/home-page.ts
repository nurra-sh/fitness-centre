import { afterNextRender, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Carousel, CarouselModule } from 'primeng/carousel';
import { PlansApi } from '../../modules/plans/services/plans-api';
import { Plan } from '../../modules/plans/types/plans.types';
import { calcSavingPercent, formatTenge, pricePerMonth } from '../../modules/plans/utils/plans.utils';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink, CarouselModule],
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
})
export class HomePage {
  readonly plans = signal<Plan[]>([]);
  readonly plansLoading = signal(true);
  readonly plansError = signal(false);

  readonly formatTenge = formatTenge;
  readonly pricePerMonth = pricePerMonth;

  readonly benefits = [
    { title: 'Современный зал', text: 'Свежее оборудование для силовых и кардио тренировок, просторные зоны для разминки.' },
    { title: 'Опытные тренеры', text: 'Помогут составить программу под вашу цель и поправят технику.' },
    { title: 'Оплата онлайн', text: 'Выберите абонемент на сайте и оплатите картой, без очередей на ресепшене.' },
    { title: 'Личный кабинет', text: 'Видно статус абонемента, дату окончания и сколько дней осталось.' },
  ];

  // фото лежат в public/, файлы с такими именами нужно добавить туда
  readonly gallery = [
    { src: 'gym1.jpg', tag: 'Зал', title: 'Силовая зона', text: 'Тренажёры и свободные веса для любых программ.' },
    { src: 'cardio1.jpg', tag: 'Зал', title: 'Кардиозона', text: 'Беговые дорожки, велотренажёры и эллипсы.' },
    { src: 'grouphall.jpg', tag: 'Занятия', title: 'Зал групповых занятий', text: 'Йога, пилатес, стретчинг и функциональный тренинг.' },
    { src: 'hamam.jpg', tag: 'Отдых', title: 'Хамам', text: 'Можно расслабиться и восстановиться после тренировки.' },
    { src: 'changingroomjpg.jpg', tag: 'Удобства', title: 'Раздевалки и душевые', text: 'Шкафчики, душевые и всё нужное после тренировки.' },
    { src: 'receptionjpg.jpg', tag: 'Клуб', title: 'Ресепшен', text: 'Покажите QR-код карты клуба, и можно проходить.' },
  ];

  readonly activeSlide = signal(0);
  private readonly carousel = viewChild(Carousel);
  private autoplayId?: ReturnType<typeof setInterval>;

  readonly steps = [
    { title: 'Выберите абонемент', text: 'Четыре варианта: на 1, 3, 6 или 12 месяцев.' },
    { title: 'Оплатите онлайн', text: 'Безопасная оплата банковской картой через Stripe.' },
    { title: 'Занимайтесь', text: 'Абонемент активируется сразу после оплаты, остаток дней виден в кабинете.' },
  ];

  constructor() {
    // автопрокрутка только в браузере и только если человек не просил убрать анимации
    afterNextRender(() => this.startAutoplay());
    inject(DestroyRef).onDestroy(() => this.stopAutoplay());

    inject(PlansApi)
      .getPlans()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (plans) => {
          this.plans.set(plans);
          this.plansLoading.set(false);
        },
        error: () => {
          this.plansError.set(true);
          this.plansLoading.set(false);
        },
      });
  }

  startAutoplay(): void {
    this.stopAutoplay();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    this.autoplayId = setInterval(() => this.carousel()?.next(), 5000);
  }

  stopAutoplay(): void {
    clearInterval(this.autoplayId);
  }

  pad(n: number): string {
    return String(n).padStart(2, '0');
  }

  savingPercent(plan: Plan): number {
    return calcSavingPercent(plan, this.plans());
  }
}