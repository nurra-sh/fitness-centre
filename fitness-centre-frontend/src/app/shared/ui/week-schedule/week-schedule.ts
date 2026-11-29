import { Component, computed, input, output } from '@angular/core';
import { GroupClass, ScheduleResponse } from '../../../modules/schedule/types/schedule.types';
import { addDays, classTypeLabel, formatWeekRange, freePlaces, weekDays } from '../../../modules/schedule/utils/schedule.utils';

/**
 * Недельный календарь занятий: 7 колонок по дням (на телефоне — список по дням).
 * Сам ничего не загружает: данные даёт страница, а календарь сообщает, какую неделю показать и на что нажали.
 */
@Component({
  selector: 'app-week-schedule',
  templateUrl: './week-schedule.html',
  styleUrl: './week-schedule.scss',
})
export class WeekSchedule {
  readonly schedule = input<ScheduleResponse | null>(null);
  readonly loading = input(false);
    readonly clickable = input(false); // можно ли нажимать на занятия
  readonly bookedIds = input<number[]>([]); // занятия, на которые записан вошедший пользователь

  readonly weekChange = output<string>(); // нужна другая неделя: отдаём её понедельник
  readonly classClick = output<GroupClass>();

  readonly classTypeLabel = classTypeLabel;
  readonly freePlaces = freePlaces;

  readonly title = computed(() => {
    const data = this.schedule();
    return data ? formatWeekRange(data.weekStart) : '';
  });

  // показывать ли кнопку «Эта неделя»
  readonly isCurrentWeek = computed(() => {
    const data = this.schedule();
    return !data || (data.today >= data.weekStart && data.today <= addDays(data.weekStart, 6));
  });

  // занятия, разложенные по дням недели
  readonly days = computed(() => {
    const data = this.schedule();
    if (!data) {
      return [];
    }
    return weekDays(data.weekStart).map((day) => ({
      ...day,
      isToday: day.date === data.today,
      classes: data.classes.filter((item) => item.date === day.date),
    }));
  });

  changeWeek(shift: number) {
    const data = this.schedule();
    if (data) {
      this.weekChange.emit(addDays(data.weekStart, shift * 7));
    }
  }

  goToday() {
    const data = this.schedule();
    if (data) {
      this.weekChange.emit(data.today);
    }
  }

  open(item: GroupClass) {
    if (this.clickable()) {
      this.classClick.emit(item);
    }
  }
}