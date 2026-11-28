import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ScheduleResponse, TrainersResponse } from '../types/schedule.types';

@Injectable({
  providedIn: 'root',
})
export class ScheduleApi {
  private readonly http = inject(HttpClient)

  /** Расписание недели; week — любой день этой недели (без него — текущая неделя) */
  getWeek(week?: string) {
    const params = week ? new HttpParams().set('week', week) : undefined
    return this.http.get<ScheduleResponse>(`${environment.apiUrl}/schedule`, { params })
  }

  getTrainers() {
    return this.http.get<TrainersResponse>(`${environment.apiUrl}/trainers`).pipe(map((response) => response.trainers))
  }
}