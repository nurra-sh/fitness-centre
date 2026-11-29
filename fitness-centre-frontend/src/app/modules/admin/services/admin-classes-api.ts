import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AttendeesResponse, CreateClassBody, CreateClassResponse } from '../../schedule/types/schedule.types';
import { MessageResponse } from '../types/admin.types';

@Injectable({
  providedIn: 'root',
})
export class AdminClassesApi {
  private readonly http = inject(HttpClient)

  createClass(body: CreateClassBody) {
    return this.http.post<CreateClassResponse>(`${environment.apiUrl}/admin/classes`, body)
  }

  cancelClass(id: number) {
    return this.http.post<MessageResponse>(`${environment.apiUrl}/admin/classes/${id}/cancel`, {})
  }

  getAttendees(id: number) {
    return this.http.get<AttendeesResponse>(`${environment.apiUrl}/admin/classes/${id}/bookings`).pipe(map((response) => response.attendees))
  }
}