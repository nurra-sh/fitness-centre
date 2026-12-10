export type ClassType = 'yoga' | 'functional' | 'pilates' | 'stretching' | 'zumba'

/** Одно групповое занятие. Дата и время уже по Алматы (их считает сервер) */
export interface GroupClass {
    id: number
    type: ClassType
    date: string // 2026-11-23
    time: string // 08:00
    endTime: string // 09:00
    durationMinutes: number
    capacity: number // всего мест
    booked: number // сколько записалось
    cancelled: boolean
    started: boolean // уже началось или прошло
    trainer: { id: number; fullName: string | null }
}

export interface ScheduleResponse {
    weekStart: string // понедельник показанной недели
    today: string
    classes: GroupClass[]
}

export interface Trainer {
    id: number
    fullName: string | null
    bio: string | null
}

export interface TrainersResponse {
    trainers: Trainer[]
}
/** Период абонемента, с которым можно ходить на групповые занятия (включительно) */
export interface GroupAccessPeriod {
    from: string
    to: string
}

export interface MyBookingsResponse {
    bookings: GroupClass[] // мои будущие записи
    groupAccess: GroupAccessPeriod[]
    frozen: GroupAccessPeriod[] // дни заморозки абонемента: записаться нельзя
}

/** Записавшийся на занятие (видят админ и тренер) */
export interface Attendee {
    id: number
    fullName: string | null
    phone: string | null
}

export interface AttendeesResponse {
    attendees: Attendee[]
}
export interface CreateClassBody {
    type: ClassType
    trainerId: number
    date: string // YYYY-MM-DD
    time: string // HH:mm
    durationMinutes: number
    capacity: number
}

export interface CreateClassResponse {
    message: string
    groupClass: GroupClass
}