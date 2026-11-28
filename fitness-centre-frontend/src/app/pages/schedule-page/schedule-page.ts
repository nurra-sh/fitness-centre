import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BehaviorSubject, catchError, of, switchMap, tap } from 'rxjs';
import { ScheduleApi } from '../../modules/schedule/services/schedule-api';
import { ScheduleResponse } from '../../modules/schedule/types/schedule.types';
import { WeekSchedule } from '../../shared/ui/week-schedule/week-schedule';

@Component({
  selector: 'app-schedule-page',
  imports: [WeekSchedule],
  templateUrl: './schedule-page.html',
  styleUrl: './schedule-page.scss',
})
export class SchedulePage {
  private readonly api = inject(ScheduleApi);

  readonly schedule = signal<ScheduleResponse | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);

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
  }

  changeWeek(week: string) {
    this.week.next(week);
  }
}