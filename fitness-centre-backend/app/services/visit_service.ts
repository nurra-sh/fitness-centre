import { DateTime } from 'luxon'
import Membership from '#models/membership'
import Visit from '#models/visit'
import { findMember } from '#services/admin_member_service'
import { isFrozenOn, todayIso } from '#services/membership_service'

const TIME_ZONE = 'Asia/Almaty'

/** Время прихода по Алматы: 18:05 */
export function visitTime(visit: Visit): string {
  return visit.visitedAt.setZone(TIME_ZONE).toFormat('HH:mm')
}

export type CheckInResult =
  | { status: 'checked_in' | 'already'; time: string }
  | { status: 'not_found' | 'blocked' | 'no_membership' }
    | { status: 'frozen'; until: string }

/** Админ отмечает приход: только у незаблокированного пользователя с действующим сегодня абонементом */
export async function checkIn(memberId: number, adminId: number): Promise<CheckInResult> {
  const member = await findMember(memberId)
  if (!member) {
    return { status: 'not_found' }
  }
  if (!member.isActive) {
    return { status: 'blocked' }
  }

  const today = todayIso()
  const membership = await Membership.query()
    .where('user_id', member.id)
    .whereNull('cancelled_at')
    .where('start_date', '<=', today)
    .where('end_date', '>=', today)
    .first()
  if (!membership) {
    return { status: 'no_membership' }
  }
    if (isFrozenOn(membership, today)) {
    return { status: 'frozen', until: membership.frozenUntil!.toISODate()! }
  }

  const existing = await Visit.query().where('user_id', member.id).where('visit_date', today).first()
  if (existing) {
    return { status: 'already', time: visitTime(existing) }
  }

  try {
    const visit = await Visit.create({
      userId: member.id,
      visitDate: DateTime.fromISO(today, { zone: 'utc' }),
      visitedAt: DateTime.now(),
      createdByAdminId: adminId,
    })
    return { status: 'checked_in', time: visitTime(visit) }
  } catch (error) {
    // двойной клик: второй запрос упирается в уникальный индекс (user_id, visit_date)
    if ((error as { code?: string }).code === '23505') {
      const visit = await Visit.query().where('user_id', member.id).where('visit_date', today).firstOrFail()
      return { status: 'already', time: visitTime(visit) }
    }
    throw error
  }
}

/** Кто пришёл сегодня: для окна «Сегодня пришли» на панели */
export async function todayVisits() {
  const visits = await Visit.query()
    .where('visit_date', todayIso())
    .preload('user')
    .preload('createdBy')
    .orderBy('visited_at', 'desc')

  return visits.map((visit) => ({
    id: visit.id,
    userId: visit.userId,
    fullName: visit.user.fullName,
    cardNumber: visit.user.cardNumber,
    time: visitTime(visit),
    createdBy: visit.createdBy?.fullName ?? null,
  }))
}

/** Удалить ошибочную отметку: только сегодняшнюю */
export async function deleteVisit(id: number): Promise<'deleted' | 'not_found' | 'not_today'> {
  const visit = await Visit.find(id)
  if (!visit) {
    return 'not_found'
  }
  if (visit.visitDate.toISODate() !== todayIso()) {
    return 'not_today'
  }

  await visit.delete()
  return 'deleted'
}

/** Для «Мой абонемент»: последнее посещение и сколько раз приходил за 30 дней */
export async function visitSummary(userId: number) {
  const last = await Visit.query().where('user_id', userId).orderBy('visited_at', 'desc').first()

  const since = DateTime.fromISO(todayIso(), { zone: 'utc' }).minus({ days: 29 }).toISODate()!
  const [{ $extras }] = await Visit.query()
    .where('user_id', userId)
    .where('visit_date', '>=', since)
    .count('* as total')

  return {
    lastDate: last ? last.visitDate.toISODate() : null,
    lastTime: last ? visitTime(last) : null,
    last30Days: Number($extras.total),
  }
}