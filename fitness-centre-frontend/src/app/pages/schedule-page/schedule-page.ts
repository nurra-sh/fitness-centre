import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { BehaviorSubject, catchError, finalize, of, switchMap, tap } from 'rxjs';
import { Auth } from '../../modules/auth/services/auth';
import { AuthApi } from '../../modules/auth/services/auth-api';
import { RolesEnum } from '../../modules/auth/types/auth.types';
import { BookingsApi } from '../../modules/schedule/services/bookings-api';
import { ScheduleApi } from '../../modules/schedule/services/schedule-api';
import { GroupClass, MyBookingsResponse, ScheduleResponse } from '../../modules/schedule/types/schedule.types';
import { classTypeLabel, freePlaces } from '../../modules/schedule/utils/schedule.utils';
import { ClassDetails } from '../../shared/ui/class-details/class-details';
import { WeekSchedule } from '../../shared/ui/week-schedule/week-schedule';

/** Что показать в окне занятия вместо кнопки (или какую кнопку) */
type BookingState = 'cancelled' | 'started' | 'loading' | 'guest' | 'staff' | 'booked' | 'frozen' | 'no_access' | 'full' | 'can_book';

@Component({
  selector: 'app-schedule-page',
  imports: [RouterLink, ButtonModule, DialogModule, WeekSchedule, ClassDetails],
  templateUrl: './schedule-page.html',
  styleUrl: './schedule-page.scss',
})
export class SchedulePage {
  private readonly api = inject(ScheduleApi);
  private readonly bookingsApi = inject(BookingsApi);
  private readonly auth = inject(Auth);
  private readonly messageService = inject(MessageService);

  readonly schedule = signal<ScheduleResponse | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);

  readonly selected = signal<GroupClass | null>(null); // окно выбранного занятия
  readonly busy = signal(false); // идёт запись или отмена
  readonly mine = signal<MyBookingsResponse | null>(null); // мои записи и периоды абонементов

  readonly isUser = computed(() => this.auth.hasRoles([RolesEnum.USER]));
  readonly bookedIds = computed(() => this.mine()?.bookings.map((item) => item.id) ?? []);
  readonly classTypeLabel = classTypeLabel;

  // какую неделю показать (undefined = текущая); новое значение -> новый запрос
  private readonly week = new BehaviorSubject<string | undefined>(undefined);

  constructor() {
    this.week
      .pipe(
        tap(() => this.loading.set(true)),
        // switchMap отменяет прошлый запрос, если быстро листать недели
        switchMap((week) => this.api.getWeek(week).pipe(catchError(() => of(null)))),
        takeUntilDestroyed(),
      )
      .subscribe((schedule) => {
        this.error.set(schedule === null);
        if (schedule) {
          this.schedule.set(schedule);
        }
        this.loading.set(false);
      });

    // страница открыта всем, гварда нет: после F5 пользователь ещё не загружен, подгружаем сами
    if (this.auth.currentUser()) {
      this.loadMine();
    } else if (this.auth.token()) {
      inject(AuthApi).me().subscribe({ next: () => this.loadMine(), error: () => {} });
    }
  }

  changeWeek(week: string) {
    this.week.next(week);
  }

  /** Мои записи нужны только посетителю (админ и тренер не записываются) */
  private loadMine() {
    if (this.isUser()) {
      this.bookingsApi.getMine().subscribe((mine) => this.mine.set(mine));
    }
  }

  /** После записи или отмены обновляем и неделю (места), и свои записи */
  private refresh() {
    this.week.next(this.schedule()?.weekStart);
    this.loadMine();
  }

  bookingState(item: GroupClass): BookingState {
    if (item.cancelled) return 'cancelled';
    if (item.started) return 'started';
    if (!this.auth.currentUser()) return this.auth.token() ? 'loading' : 'guest';
    if (!this.isUser()) return 'staff';

    const mine = this.mine();
    if (!mine) return 'loading';
    if (this.bookedIds().includes(item.id)) return 'booked';
    if (mine.frozen.some((period) => period.from <= item.date && item.date <= period.to)) return 'frozen';
    // абонемент с групповыми занятиями должен действовать в день занятия
    if (!mine.groupAccess.some((period) => period.from <= item.date && item.date <= period.to)) return 'no_access';
    if (freePlaces(item) === 0) return 'full';
    return 'can_book';
  }

  book(item: GroupClass) {
    this.busy.set(true);
    this.bookingsApi
      .book(item.id)
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: (response) => {
          this.messageService.add({ key: 'app', severity: 'success', summary: 'Готово', detail: response.message });
          this.selected.set(null);
          this.refresh();
        },
        error: () => this.refresh(), // текст ошибки (например, «Свободных мест нет») покажет интерсептор
      });
  }

  cancelBooking(item: GroupClass) {
    this.busy.set(true);
    this.bookingsApi
      .cancel(item.id)
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: (response) => {
          this.messageService.add({ key: 'app', severity: 'success', summary: 'Готово', detail: response.message });
          this.selected.set(null);
          this.refresh();
        },
        error: () => this.refresh(),
      });
  }
}