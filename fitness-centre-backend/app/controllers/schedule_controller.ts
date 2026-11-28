import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import { scheduleQueryValidator } from '#validators/schedule'
import { getWeekSchedule, listTrainers } from '#services/schedule_service'

export default class ScheduleController {
  /** GET /schedule?week=2026-11-23 — расписание недели, доступно всем */
  async index({ request, response }: HttpContext) {
    const { week } = await request.validateUsing(scheduleQueryValidator)
    const weekIso = week ? DateTime.fromJSDate(week).toISODate()! : undefined

    return response.ok(await getWeekSchedule(weekIso))
  }

  /** GET /trainers — список тренеров для «О нас» и для формы занятия */
  async trainers({ response }: HttpContext) {
    return response.ok({ trainers: await listTrainers() })
  }
}