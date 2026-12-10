import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { MessageModule } from 'primeng/message';
import { SelectModule } from 'primeng/select';
import { SelectButtonModule } from 'primeng/selectbutton';
import { BehaviorSubject, catchError, finalize, of, switchMap, tap } from 'rxjs';
import { AdminClassesApi } from '../../modules/admin/services/admin-classes-api';
import { ScheduleApi } from '../../modules/schedule/services/schedule-api';
import { Attendee, ClassType, GroupClass, ScheduleResponse } from '../../modules/schedule/types/schedule.types';
import { CLASS_TYPES, classTypeLabel, formatLongDate, toIsoDate } from '../../modules/schedule/utils/schedule.utils';
import { ClassDetails } from '../../shared/ui/class-details/class-details';
import { WeekSchedule } from '../../shared/ui/week-schedule/week-schedule';
import { Confirm } from '../../shared/services/confirm';

/** 07:00, 07:30 … 21:30 — время начала занятия */
const TIME_OPTIONS = Array.from({ length: 30 }, (_, index) => {
  const minutes = 7 * 60 + index * 30;
  const time = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${minutes % 60 === 0 ? '00' : '30'}`;
  return { label: time, value: time };
});

@Component({
  selector: 'app-admin-schedule-page',
  imports: [
    ReactiveFormsModule, RouterLink, ButtonModule, DatePickerModule, DialogModule, InputNumberModule,
        MessageModule, SelectModule, SelectButtonModule, WeekSchedule, ClassDetails,
  ],
  templateUrl: './admin-schedule-page.html',
  styleUrl: './admin-schedule-page.scss',
})
export class AdminSchedulePage {
  private readonly scheduleApi = inject(ScheduleApi);
  private readonly confirm = inject(Confirm);
  private readonly classesApi = inject(AdminClassesApi);
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly messageService = inject(MessageService);

  readonly schedule = signal<ScheduleResponse | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);

  readonly formOpen = signal(false); // окно «Новое занятие»
  readonly saving = signal(false);
  readonly selected = signal<GroupClass | null>(null); // окно выбранного занятия
    readonly attendees = signal<Attendee[] | null>(null); // кто записан на выбранное занятие (null = грузится)
  readonly cancelling = signal(false);

  readonly typeOptions = CLASS_TYPES;
  readonly timeOptions = TIME_OPTIONS;
  readonly durationOptions = [
    { label: '45 мин', value: 45 },
    { label: '60 мин', value: 60 },
    { label: '90 мин', value: 90 },
  ];
  readonly trainerOptions = signal<{ label: string; value: number }[]>([]);
  readonly today = new Date(); // в календаре нельзя выбрать прошедший день

  readonly classTypeLabel = classTypeLabel;
  readonly formatLongDate = formatLongDate;

  readonly form = this.formBuilder.group({
    type: this.formBuilder.control<ClassType | null>(null, Validators.required),
    trainerId: this.formBuilder.control<number | null>(null, Validators.required),
    date: this.formBuilder.control<Date | null>(null, Validators.required),
    time: this.formBuilder.control<string | null>(null, Validators.required),
    durationMinutes: [60, Validators.required],
    capacity: [12, [Validators.required, Validators.min(1), Validators.max(50)]],
  });

  // какую неделю показать; новое значение (даже то же самое) -> новый запрос
  private readonly week = new BehaviorSubject<string | undefined>(undefined);

  constructor() {
    this.week
      .pipe(
        tap(() => this.loading.set(true)),
        switchMap((week) => this.scheduleApi.getWeek(week).pipe(catchError(() => of(null)))),
        takeUntilDestroyed(),
      )
      .subscribe((schedule) => {
        this.error.set(schedule === null);
        if (schedule) {
          this.schedule.set(schedule);
        }
        this.loading.set(false);
      });

    this.scheduleApi
      .getTrainers()
      .pipe(takeUntilDestroyed())
      .subscribe((trainers) =>
        this.trainerOptions.set(trainers.map((trainer) => ({ label: trainer.fullName ?? `Тренер №${trainer.id}`, value: trainer.id }))),
      );
  }

  changeWeek(week: string) {
    this.week.next(week);
  }

  
  /** Клик по занятию: открываем окно и загружаем, кто записан */
  openClass(item: GroupClass) {
    this.selected.set(item);
    this.attendees.set(null);
    this.classesApi.getAttendees(item.id).subscribe((attendees) => {
      // пока грузилось, могли открыть другое занятие
      if (this.selected()?.id === item.id) {
        this.attendees.set(attendees);
      }
    });
  }

  /** Перезагрузить ту же неделю (после добавления или отмены) */
  private reload() {
    this.week.next(this.schedule()?.weekStart);
  }

  /** Ошибка под полем, если оно тронуто и неверно */
  invalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.touched && control.invalid;
  }

  openForm() {
    this.form.reset(); // вид, тренер, дата, время пустые; 60 минут и 12 мест по умолчанию
    this.formOpen.set(true);
  }

  save() {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    this.saving.set(true);
    this.classesApi
      .createClass({
        type: value.type!,
        trainerId: value.trainerId!,
        date: toIsoDate(value.date!),
        time: value.time!,
        durationMinutes: value.durationMinutes,
        capacity: value.capacity,
      })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (response) => {
          this.messageService.add({ key: 'app', severity: 'success', summary: 'Готово', detail: response.message });
          this.formOpen.set(false);
          this.week.next(response.groupClass.date); // показываем неделю нового занятия
        },
        error: (error: HttpErrorResponse) => {
          // «Нельзя создать занятие в прошлом» и т.п. — под нужным полем (тост покажет интерсептор)
          for (const item of (error.error?.errors ?? []) as { field?: string; message?: string }[]) {
            const control = item.field ? this.form.get(item.field) : null;
            control?.setErrors({ server: item.message });
            control?.markAsTouched();
          }
        },
      });
  }

  async cancelSelected() {
    const item = this.selected();
    if (!item || this.cancelling()) {
      return;
    }
    if (!(await this.confirm.ask(`Отменить занятие «${classTypeLabel(item.type)}» ${formatLongDate(item.date)} в ${item.time}?`))) {
      return;
    }

    this.cancelling.set(true);
    this.classesApi
      .cancelClass(item.id)
      .pipe(finalize(() => this.cancelling.set(false)))
      .subscribe({
        next: (response) => {
          this.messageService.add({ key: 'app', severity: 'success', summary: 'Готово', detail: response.message });
          this.selected.set(null);
          this.reload();
        },
        error: () => this.reload(), // текст ошибки покажет интерсептор
      });
  }
}