import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { MessageResponse } from '../../admin/types/admin.types';
import { MyBookingsResponse } from '../types/schedule.types';

/** Запись посетителя на групповые занятия */
@Injectable({
  providedIn: 'root',
})
export class BookingsApi {
  private readonly http = inject(HttpClient)

  getMine() {
    return this.http.get<MyBookingsResponse>(`${environment.apiUrl}/bookings/me`)
  }

  book(classId: number) {
    return this.http.post<MessageResponse>(`${environment.apiUrl}/classes/${classId}/book`, {})
  }

  cancel(classId: number) {
    return this.http.delete<MessageResponse>(`${environment.apiUrl}/classes/${classId}/book`)
  }
}