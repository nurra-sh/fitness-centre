import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import GroupClass from '#models/group_class'
import { scheduleQueryValidator } from '#validators/schedule'
import { getWeekSchedule } from '#services/schedule_service'
import { listAttendees } from '#services/booking_service'

export default class TrainerClassesController {
  /** GET /trainer/classes?week=2026-11-23 — занятия недели, которые ведёт этот тренер */
  async index({ auth, request, response }: HttpContext) {
    const trainer = auth.getUserOrFail()
    const { week } = await request.validateUsing(scheduleQueryValidator)
    const weekIso = week ? DateTime.fromJSDate(week).toISODate()! : undefined

    return response.ok(await getWeekSchedule(weekIso, trainer.id))
  }

  /** GET /trainer/classes/:id/bookings — кто записан (только на своё занятие) */
  async bookings({ auth, params, response }: HttpContext) {
    const trainer = auth.getUserOrFail()
    const groupClass = await GroupClass.query()
      .where('id', Number(params.id))
      .where('trainer_id', trainer.id)
      .first()

    if (!groupClass) {
      return response.notFound({ message: 'Занятие не найдено' })
    }

    return response.ok({ attendees: await listAttendees(groupClass.id) })
  }
}