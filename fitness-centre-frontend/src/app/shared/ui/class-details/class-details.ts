import { Component, input } from '@angular/core';
import { TagModule } from 'primeng/tag';
import { Attendee, GroupClass } from '../../../modules/schedule/types/schedule.types';
import { formatLongDate } from '../../../modules/schedule/utils/schedule.utils';

/**
 * Подробности занятия для окна (дата, тренер, места, статус).
 * Если передать attendees — ниже покажется список записавшихся (для админа и тренера).
 */
@Component({
  selector: 'app-class-details',
  imports: [TagModule],
  templateUrl: './class-details.html',
  styleUrl: './class-details.scss',
})
export class ClassDetails {
  readonly groupClass = input.required<GroupClass>();
  // undefined — список не нужен; null — ещё загружается
  readonly attendees = input<Attendee[] | null | undefined>(undefined);

  readonly formatLongDate = formatLongDate;
}