import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, switchMap, takeWhile, timer } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { MembershipsApi } from '../../modules/memberships/services/memberships-api';
import { MembershipItem, MyMembershipResponse } from '../../modules/memberships/types/memberships.types';
import {
  addDays,
  formatCardNumber,
  formatDate,
  MIN_FREEZE_DAYS,
  pluralDays,
} from '../../modules/memberships/utils/memberships.utils';
import { QRCodeComponent } from 'angularx-qrcode';
import { MessageService } from 'primeng/api';
import { Auth } from '../../modules/auth/services/auth';
import { RolesEnum } from '../../modules/auth/types/auth.types';
import { BookingsApi } from '../../modules/schedule/services/bookings-api';
import { GroupClass } from '../../modules/schedule/types/schedule.types';
import { classTypeLabel, formatLongDate } from '../../modules/schedule/utils/schedule.utils';
import { Confirm } from '../../shared/services/confirm';

const POLL_INTERVAL_MS = 2000;
const MAX_POLLS = 10; // 10 раз по 2 секунды: столько ждём подтверждение оплаты от Stripe

@Component({
  selector: 'app-my-membership-page',
  imports: [RouterLink, QRCodeComponent, FormsModule, ButtonModule, DialogModule, InputNumberModule],
  templateUrl: './my-membership-page.html',
  styleUrl: './my-membership-page.scss',
})
export class MyMembershipPage {
  private readonly membershipsApi = inject(MembershipsApi);
  private readonly confirm = inject(Confirm);
  private readonly bookingsApi = inject(BookingsApi);
  private readonly messageService = inject(MessageService);
  private readonly auth = inject(Auth);

  readonly data = signal<MyMembershipResponse | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly waiting = signal(false); // идёт ожидание подтверждения оплаты
  readonly stillPending = signal(false); // ждали, но платёж так и не подтвердился

  // ?payment=success приходит после оплаты: Kaspi (сразу) и Stripe (подтверждение придёт чуть позже)
  readonly justPaid = inject(ActivatedRoute).snapshot.queryParamMap.get('payment') === 'success';

  // мои записи на групповые занятия (только у посетителя; админ и тренер не записываются)
  readonly isUser = computed(() => this.auth.hasRoles([RolesEnum.USER]));
  readonly bookings = signal<GroupClass[]>([]);
  readonly cancellingId = signal<number | null>(null);
  readonly classTypeLabel = classTypeLabel;
  readonly formatLongDate = formatLongDate;
  readonly formatCardNumber = formatCardNumber;
  readonly formatDate = formatDate;
  readonly pluralDays = pluralDays;

  // заморозка: окно с выбором количества дней
  readonly freezeOpen = signal(false);
  readonly freezing = signal(false);
  readonly freezeDays = signal(MIN_FREEZE_DAYS);
  readonly minFreezeDays = MIN_FREEZE_DAYS;
  readonly addDays = addDays;

  constructor() {
    this.loadBookings();
    timer(0, POLL_INTERVAL_MS)
      .pipe(
        switchMap(() => this.membershipsApi.getMine()),
        // повторяем запрос, только если человек вернулся с оплаты, а платёж ещё не подтверждён
        takeWhile((data, index) => this.justPaid && data.hasPendingPayment && index < MAX_POLLS, true),
        takeUntilDestroyed(),
      )
      .subscribe({
        next: (data) => {
          this.data.set(data);
          this.loading.set(false);
          this.waiting.set(this.justPaid && data.hasPendingPayment);
        },
        error: () => {
          // если данные уже были показаны, не заменяем их ошибкой из-за одного неудачного запроса
          if (!this.data()) {
            this.error.set(true);
          }
          this.loading.set(false);
          this.waiting.set(false);
        },
        complete: () => {
          this.waiting.set(false);
          this.stillPending.set(this.justPaid && Boolean(this.data()?.hasPendingPayment));
        },
      });
  }

  private loadBookings() {
    if (this.isUser()) {
      this.bookingsApi.getMine().subscribe((mine) => this.bookings.set(mine.bookings));
    }
  }

  openFreeze() {
    this.freezeDays.set(MIN_FREEZE_DAYS);
    this.freezeOpen.set(true);
  }

  freeze(current: MembershipItem) {
    this.freezing.set(true);
    this.membershipsApi
      .freeze(current.id, this.freezeDays())
      .pipe(finalize(() => this.freezing.set(false)))
      .subscribe({
        next: (response) => {
          this.messageService.add({ key: 'app', severity: 'success', summary: 'Готово', detail: response.message, life: 6000 });
          this.freezeOpen.set(false);
          this.membershipsApi.getMine().subscribe((data) => this.data.set(data)); // новые даты и плашка «Заморожен»
          this.loadBookings(); // записи на дни заморозки отменились
        },
        // текст ошибки покажет интерсептор
      });
  }

  async cancelBooking(item: GroupClass) {
    if (!(await this.confirm.ask(`Отменить запись на «${classTypeLabel(item.type)}» ${formatLongDate(item.date)} в ${item.time}?`))) {
      return;
    }
    this.cancellingId.set(item.id);
    this.bookingsApi.cancel(item.id).subscribe({
      next: (response) => {
        this.messageService.add({ key: 'app', severity: 'success', summary: 'Готово', detail: response.message });
        this.cancellingId.set(null);
        this.loadBookings();
      },
      error: () => this.cancellingId.set(null), // текст ошибки покажет интерсептор
    });
  }
}