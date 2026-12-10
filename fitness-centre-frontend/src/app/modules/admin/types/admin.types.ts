import { PaginationMeta } from '../../../core/types/global.types';

export type MemberStatusFilter = 'active' | 'expiring' | 'expired' | 'none' | 'blocked'
export type MemberMembershipStatus = 'active' | 'upcoming' | 'expired' | 'none'

export interface MemberMembership {
    status: MemberMembershipStatus
    planName: string | null
    startDate: string | null // YYYY-MM-DD
    endDate: string | null // YYYY-MM-DD, последний день включительно (с учётом оплаченных наперёд)
    daysLeft: number
    expiringSoon: boolean
    frozenUntil: string | null // заморожен сегодня: до какого дня включительно (иначе null)
}

export interface MemberRow {
    id: number
    fullName: string | null
    email: string
    phone: string | null
    iin: string | null // только маска, например ********0123
    cardNumber: string | null
    isActive: boolean // false = заблокирован
    createdAt: string
    membership: MemberMembership
    visitedTodayAt: string | null // во сколько сегодня отмечен приход (18:05) или null
}

export interface MembersResponse {
    meta: PaginationMeta
    data: MemberRow[]
}

export interface MembersFilters {
    page?: number
    perPage?: number
    search?: string
    status?: MemberStatusFilter
}

export interface DashboardStats {
    totalMembers: number
    activeMembers: number
    expiringMembers: number
    visitsToday: number // сколько человек пришло сегодня
}

/** Строка окна «Сегодня пришли» */
export interface TodayVisit {
    id: number
    userId: number
    fullName: string | null
    cardNumber: string | null
    time: string // 18:05
    createdBy: string | null // какой админ отметил
}

export interface TodayVisitsResponse {
    visits: TodayVisit[]
}
export type OfflinePaymentMethod = 'kaspi' | 'cash'

export interface CreateMemberBody {
    fullName: string
    email: string
    phone: string
    iin?: string
    planId?: number
    paymentMethod?: OfflinePaymentMethod
}

export interface CreateMemberResponse {
    member: {
        id: number
        fullName: string
        email: string
        phone: string
        cardNumber: string | null
    }
    membership: { planName: string; startDate: string; endDate: string } | null
    temporaryPassword: string
}
export type MembershipRowStatus = 'active' | 'upcoming' | 'expired' | 'cancelled'

export interface MemberDetails {
    member: {
        id: number
        fullName: string | null
        email: string
        phone: string | null
        iin: string | null // полностью: только в карточке
        cardNumber: string | null
        isActive: boolean
        mustChangePassword: boolean
        createdAt: string
        createdBy: string | null // имя админа или null, если зарегистрировался сам
    }
    membership: MemberMembership // сводка: действует ли и до какого числа
    memberships: {
        id: number
        planName: string
        startDate: string
        endDate: string
        status: MembershipRowStatus
        daysLeft: number
        method: string
        cancelledAt: string | null
        frozenFrom: string | null // заморозка (null = не замораживали)
        frozenUntil: string | null
    }[]
    payments: {
        id: number
        planName: string
        amount: number
        method: string
        status: string
        createdAt: string
        createdBy: string | null
    }[]
    visits: {
        id: number
        date: string // 2026-12-02
        time: string // 18:05
        createdBy: string | null
    }[] // последние 30 посещений
}

export interface UpdateMemberBody {
    fullName: string
    email: string
    phone: string
    iin: string | null // null = убрать ИИН
}

export interface IssueMembershipBody {
    planId: number
    paymentMethod: OfflinePaymentMethod
}

export interface MessageResponse {
    message: string
}