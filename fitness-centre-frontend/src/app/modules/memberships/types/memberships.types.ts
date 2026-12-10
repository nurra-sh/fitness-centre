export type PaymentMethod = 'debit_card' | 'kaspi'
export type PaymentStatus = 'pending' | 'paid' | 'confirmed' | 'cancelled'
export type MembershipStatus = 'active' | 'upcoming' | 'expired'

export interface MembershipItem {
    id: number
    plan: { id: number; name: string; months: number } | null
    startDate: string // YYYY-MM-DD
    endDate: string // YYYY-MM-DD, последний день включительно
    status: MembershipStatus
    daysLeft: number
    daysUntilStart: number
    frozenFrom: string | null // заморозка: первый день (null = не замораживали)
    frozenUntil: string | null // последний день заморозки, включительно
    isFrozen: boolean // заморожен прямо сегодня
    maxFreezeDays: number // лимит тарифа (0 = заморозка не предусмотрена)
    canFreeze: boolean // можно ли заморозить сейчас (один раз на абонемент)
}

export interface PaymentItem {
    id: number
    planName: string
    amount: number
    method: PaymentMethod
    status: PaymentStatus
    createdAt: string
    paidAt: string | null
}

export interface MyMembershipResponse {
    cardNumber: string | null
    current: MembershipItem | null
    upcoming: MembershipItem[]
    history: MembershipItem[]
    totalDaysLeft: number
        hasPendingPayment: boolean
    payments: PaymentItem[]
    visits: VisitSummary
}

/** Посещения зала для «Мой абонемент» */
export interface VisitSummary {
    lastDate: string | null // 2026-12-02
    lastTime: string | null // 18:05
    last30Days: number // сколько раз приходил за последние 30 дней
}

export interface PurchaseBody {
    planId: number
    paymentMethod: PaymentMethod
}

export interface PurchaseResponse {
    paymentId: number
    status: PaymentStatus
        url?: string | null // адрес страницы оплаты Stripe (только для оплаты картой)
}

export interface FreezeResponse {
    message: string // «Абонемент заморожен до … и теперь действует до …»
}
