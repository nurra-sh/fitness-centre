import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DialogModule } from 'primeng/dialog';
import { BehaviorSubject, catchError, of, switchMap, tap } from 'rxjs';
import { TrainerApi } from '../../modules/trainer/services/trainer-api';
import { Attendee, GroupClass, ScheduleResponse } from '../../modules/schedule/types/schedule.types';
import { classTypeLabel } from '../../modules/schedule/utils/schedule.utils';
import { ClassDetails } from '../../shared/ui/class-details/class-details';
import { WeekSchedule } from '../../shared/ui/week-schedule/week-schedule';

/** Кабинет тренера: его занятия по неделям и кто на них записан */
@Component({
  selector: 'app-trainer-page',
  imports: [DialogModule, WeekSchedule, ClassDetails],
  templateUrl: './trainer-page.html',
  styleUrl: './trainer-page.scss',
})
export class TrainerPage {
  private readonly api = inject(TrainerApi);

  readonly schedule = signal<ScheduleResponse | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);

  readonly selected = signal<GroupClass | null>(null);
  readonly attendees = signal<Attendee[] | null>(null);
  readonly classTypeLabel = classTypeLabel;

  private readonly week = new BehaviorSubject<string | undefined>(undefined);

  constructor() {
    this.week
      .pipe(
        tap(() => this.loading.set(true)),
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

  /** Клик по занятию: открываем окно и загружаем, кто записан */
  openClass(item: GroupClass) {
    this.selected.set(item);
    this.attendees.set(null);
    this.api.getAttendees(item.id).subscribe((attendees) => {
      if (this.selected()?.id === item.id) {
        this.attendees.set(attendees);
      }
    });
  }
}