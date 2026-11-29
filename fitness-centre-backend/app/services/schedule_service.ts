import { DateTime } from 'luxon'
import GroupClass from '#models/group_class'
import User from '#models/user'
import { ClassType } from '#enums/class_enums'
import { RolesEnum } from '#enums/role_enums'
import { todayIso } from '#services/membership_service'

const TIME_ZONE = 'Asia/Almaty'

/** Понедельник недели, в которую попадает дата (без даты — текущая неделя в Алматы) */
export function weekStart(dateIso?: string): DateTime {
  const base = dateIso
    ? DateTime.fromISO(dateIso, { zone: TIME_ZONE })
    : DateTime.now().setZone(TIME_ZONE)
  return base.startOf('week') // в luxon неделя начинается с понедельника
}

/**
 * Занятие для фронтенда. Дата и время сразу по Алматы,
 * поэтому фронтенду не нужно думать о часовых поясах.
 */
export function serializeClass(groupClass: GroupClass) {
  const start = groupClass.startsAt.setZone(TIME_ZONE)
  const end = start.plus({ minutes: groupClass.durationMinutes })

  return {
    id: groupClass.id,
    type: groupClass.type,
    date: start.toISODate()!, // 2026-11-23
    time: start.toFormat('HH:mm'), // 08:00
    endTime: end.toFormat('HH:mm'), // 09:00
    durationMinutes: groupClass.durationMinutes,
    capacity: groupClass.capacity,
    booked: Number(groupClass.$extras.bookings_count ?? 0), // сколько уже записалось
    cancelled: groupClass.cancelledAt !== null,
    started: start <= DateTime.now(), // уже началось или прошло
    trainer: { id: groupClass.trainer.id, fullName: groupClass.trainer.fullName },
  }
}

/** Все занятия одной недели (понедельник–воскресенье), включая отменённые */
/** Все занятия одной недели (понедельник–воскресенье), включая отменённые; trainerId — только занятия этого тренера */
export async function getWeekSchedule(dateIso?: string, trainerId?: number) {
  const from = weekStart(dateIso)
  const to = from.plus({ weeks: 1 })

  const query = GroupClass.query()
    .where('starts_at', '>=', from.toJSDate())
    .where('starts_at', '<', to.toJSDate())
    .preload('trainer')
    .withCount('bookings')
    .orderBy('starts_at')

  if (trainerId) {
    query.where('trainer_id', trainerId)
  }

  const classes = await query

  return {
    weekStart: from.toISODate()!,
    today: todayIso(), // чтобы фронтенд подсветил сегодняшний день
    classes: classes.map(serializeClass),
  }
}

/** Действующие тренеры: для «О нас» и для выбора тренера в форме занятия */
export async function listTrainers() {
  const trainers = await User.query()
    .whereHas('role', (role) => role.where('name', RolesEnum.TRAINER))
    .where('is_active', true)
    .orderBy('id')

  return trainers.map((trainer) => ({ id: trainer.id, fullName: trainer.fullName, bio: trainer.bio }))
}

export interface CreateClassData {
  type: ClassType
  trainerId: number
  date: string // YYYY-MM-DD
  time: string // HH:mm
  durationMinutes: number
  capacity: number
}

/** Админ создаёт разовое занятие. Пересечения по времени не проверяем (так решили) */
export async function createClass(data: CreateClassData): Promise<GroupClass | 'trainer_not_found' | 'in_past'> {
  const trainer = await User.query()
    .where('id', data.trainerId)
    .whereHas('role', (role) => role.where('name', RolesEnum.TRAINER))
    .where('is_active', true)
    .first()
  if (!trainer) {
    return 'trainer_not_found'
  }

  // дата и время вводятся по Алматы
  const startsAt = DateTime.fromISO(`${data.date}T${data.time}`, { zone: TIME_ZONE })
  if (startsAt <= DateTime.now()) {
    return 'in_past'
  }

  const groupClass = await GroupClass.create({
    type: data.type,
    trainerId: trainer.id,
    startsAt,
    durationMinutes: data.durationMinutes,
    capacity: data.capacity,
  })
  groupClass.$setRelated('trainer', trainer)
  return groupClass
}

/** Отмена занятия: строка остаётся (в расписании будет «Отменено»), записи не удаляются */
export async function cancelClass(id: number): Promise<'cancelled' | 'not_found' | 'already_cancelled' | 'already_started'> {
  const groupClass = await GroupClass.find(id)
  if (!groupClass) {
    return 'not_found'
  }
  if (groupClass.cancelledAt) {
    return 'already_cancelled'
  }
  if (groupClass.startsAt <= DateTime.now()) {
    return 'already_started'
  }

  groupClass.cancelledAt = DateTime.now()
  await groupClass.save()
  return 'cancelled'
}