import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import ClassBooking from '#models/class_booking'
import GroupClass from '#models/group_class'
import Membership from '#models/membership'
import { serializeClass } from '#services/schedule_service'
import { isFrozenOn, todayIso } from '#services/membership_service'

const TIME_ZONE = 'Asia/Almaty'

/**
 * Периоды абонементов, с которыми можно ходить на групповые занятия (тарифы на 3, 6 и 12 месяцев).
 * Фронтенд по ним заранее показывает, можно ли записаться на занятие в конкретный день.
 */
export async function groupAccessPeriods(userId: number) {
  const memberships = await Membership.query()
    .where('user_id', userId)
    .whereNull('cancelled_at')
    .where('end_date', '>=', todayIso())
    .whereHas('plan', (plan) => plan.where('includes_group_classes', true))
    .orderBy('start_date')

  return memberships.map((membership) => ({
    from: membership.startDate.toISODate()!,
    to: membership.endDate.toISODate()!, // включительно
  }))
}

/** Текущие и будущие заморозки: в эти дни записаться нельзя */
export async function frozenPeriods(userId: number) {
  const memberships = await Membership.query()
    .where('user_id', userId)
    .whereNull('cancelled_at')
    .where('frozen_until', '>=', todayIso())
    .orderBy('frozen_from')

  return memberships.map((membership) => ({
    from: membership.frozenFrom!.toISODate()!,
    to: membership.frozenUntil!.toISODate()!, // включительно
  }))
}

/** Мои будущие записи (и отменённые админом занятия, чтобы человек увидел «Отменено») */
export async function myBookings(userId: number) {
  const classes = await GroupClass.query()
    .whereHas('bookings', (booking) => booking.where('user_id', userId))
    .where('starts_at', '>', DateTime.now().toJSDate())
    .preload('trainer')
    .withCount('bookings')
    .orderBy('starts_at')

  return classes.map(serializeClass)
}

export type BookResult = 'booked' | 'not_found' | 'cancelled' | 'started' | 'no_membership' | 'frozen' | 'already_booked' | 'full'

/**
 * Запись на занятие. Всё в транзакции, а строка занятия блокируется (forUpdate):
 * если двое одновременно берут последнее место, второй подождёт и увидит, что мест нет.
 */
export async function bookClass(userId: number, classId: number): Promise<BookResult> {
  return db.transaction(async (trx) => {
    const groupClass = await GroupClass.query({ client: trx }).where('id', classId).forUpdate().first()
    if (!groupClass) {
      return 'not_found'
    }
    if (groupClass.cancelledAt) {
      return 'cancelled'
    }
    if (groupClass.startsAt <= DateTime.now()) {
      return 'started'
    }

    // абонемент с групповыми занятиями должен действовать в день занятия
    const classDate = groupClass.startsAt.setZone(TIME_ZONE).toISODate()!
    const membership = await Membership.query({ client: trx })
      .where('user_id', userId)
      .whereNull('cancelled_at')
      .where('start_date', '<=', classDate)
      .where('end_date', '>=', classDate)
      .whereHas('plan', (plan) => plan.where('includes_group_classes', true))
      .first()
    if (!membership) {
      return 'no_membership'
    }

        if (isFrozenOn(membership, classDate)) {
      return 'frozen'
    }

    const bookings = await ClassBooking.query({ client: trx }).where('group_class_id', classId)
    if (bookings.some((booking) => booking.userId === userId)) {
      return 'already_booked'
    }
    if (bookings.length >= groupClass.capacity) {
      return 'full'
    }

    await ClassBooking.create({ groupClassId: classId, userId }, { client: trx })
    return 'booked'
  })
}

/** Отмена своей записи: можно до начала занятия */
export async function cancelBooking(userId: number, classId: number): Promise<'cancelled' | 'not_found' | 'started' | 'not_booked'> {
  const groupClass = await GroupClass.find(classId)
  if (!groupClass) {
    return 'not_found'
  }
  if (groupClass.startsAt <= DateTime.now()) {
    return 'started'
  }

  const booking = await ClassBooking.query().where('group_class_id', classId).where('user_id', userId).first()
  if (!booking) {
    return 'not_booked'
  }

  await booking.delete()
  return 'cancelled'
}

/** Кто записан на занятие: для админа и для тренера этого занятия */
export async function listAttendees(classId: number) {
  const bookings = await ClassBooking.query()
    .where('group_class_id', classId)
    .preload('user')
    .orderBy('created_at')

  return bookings.map((booking) => ({
    id: booking.user.id,
    fullName: booking.user.fullName,
    phone: booking.user.phone,
  }))
}