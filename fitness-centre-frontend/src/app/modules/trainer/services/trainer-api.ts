import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AttendeesResponse, ScheduleResponse } from '../../schedule/types/schedule.types';

/** Кабинет тренера: его занятия и кто на них записан */
@Injectable({
  providedIn: 'root',
})
export class TrainerApi {
  private readonly http = inject(HttpClient)

  getWeek(week?: string) {
    const params = week ? new HttpParams().set('week', week) : undefined
    return this.http.get<ScheduleResponse>(`${environment.apiUrl}/trainer/classes`, { params })
  }

  getAttendees(classId: number) {
    return this.http.get<AttendeesResponse>(`${environment.apiUrl}/trainer/classes/${classId}/bookings`).pipe(map((response) => response.attendees))
  }
}