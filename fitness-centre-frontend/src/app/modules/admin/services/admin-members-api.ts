import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { CreateMemberBody, CreateMemberResponse, DashboardStats, IssueMembershipBody, MemberDetails, MembersFilters, MembersResponse, MessageResponse, TodayVisitsResponse, UpdateMemberBody } from '../types/admin.types';

@Injectable({
  providedIn: 'root',
})
export class AdminMembersApi {
  private readonly http = inject(HttpClient)

  getStats() {
    return this.http.get<DashboardStats>(`${environment.apiUrl}/admin/dashboard-stats`)
  }

  getMembers(filters: MembersFilters = {}) {
    let params = new HttpParams()

    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value))
      }
    }

    return this.http.get<MembersResponse>(`${environment.apiUrl}/admin/members`, { params })
  }
    createMember(body: CreateMemberBody) {
    return this.http.post<CreateMemberResponse>(`${environment.apiUrl}/admin/members`, body)
  }
    getMember(id: number) {
    return this.http.get<MemberDetails>(`${environment.apiUrl}/admin/members/${id}`)
  }

  updateMember(id: number, body: UpdateMemberBody) {
    return this.http.put<MessageResponse>(`${environment.apiUrl}/admin/members/${id}`, body)
  }

  issueMembership(id: number, body: IssueMembershipBody) {
    return this.http.post<MessageResponse>(`${environment.apiUrl}/admin/members/${id}/memberships`, body)
  }

  cancelMembership(id: number, membershipId: number) {
    return this.http.post<MessageResponse>(`${environment.apiUrl}/admin/members/${id}/memberships/${membershipId}/cancel`, {})
  }

  resetPassword(id: number) {
    return this.http.post<{ temporaryPassword: string }>(`${environment.apiUrl}/admin/members/${id}/reset-password`, {})
  }

  setBlocked(id: number, blocked: boolean) {
    return this.http.post<MessageResponse>(`${environment.apiUrl}/admin/members/${id}/${blocked ? 'block' : 'unblock'}`, {})
  }
  
  /** Отметить приход в зал */
  checkIn(id: number) {
    return this.http.post<MessageResponse>(`${environment.apiUrl}/admin/members/${id}/visits`, {})
  }

  getTodayVisits() {
    return this.http.get<TodayVisitsResponse>(`${environment.apiUrl}/admin/visits/today`)
  }

  deleteVisit(visitId: number) {
    return this.http.delete<MessageResponse>(`${environment.apiUrl}/admin/visits/${visitId}`)
  }
}