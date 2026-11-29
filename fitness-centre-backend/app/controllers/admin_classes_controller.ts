import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import { createClassValidator } from '#validators/schedule'
import { cancelClass, createClass, serializeClass } from '#services/schedule_service'
import { listAttendees } from '#services/booking_service'
import GroupClass from '#models/group_class'

export default class AdminClassesController {
  /** POST /admin/classes — новое занятие в расписании */
  async store({ request, response }: HttpContext) {
    const payload = await request.validateUsing(createClassValidator)

    const result = await createClass({
      ...payload,
      date: DateTime.fromJSDate(payload.date).toISODate()!,
    })

    if (result === 'trainer_not_found') {
      return response.unprocessableEntity({ errors: [{ field: 'trainerId', message: 'Тренер не найден' }] })
    }
    if (result === 'in_past') {
      return response.unprocessableEntity({
        errors: [{ field: 'time', message: 'Нельзя создать занятие в прошлом' }],
      })
    }

    return response.created({ message: 'Занятие добавлено', groupClass: serializeClass(result) })
  }

  /** POST /admin/classes/:id/cancel — отменить занятие */
  async cancel({ params, response }: HttpContext) {
    const result = await cancelClass(Number(params.id))

    switch (result) {
      case 'not_found':
        return response.notFound({ message: 'Занятие не найдено' })
      case 'already_cancelled':
        return response.conflict({ message: 'Занятие уже отменено' })
      case 'already_started':
        return response.conflict({ message: 'Занятие уже началось или прошло' })
      default:
        return response.ok({ message: 'Занятие отменено' })
    }
  }
  
  /** GET /admin/classes/:id/bookings — кто записан на занятие */
  async bookings({ params, response }: HttpContext) {
    const groupClass = await GroupClass.find(Number(params.id))
    if (!groupClass) {
      return response.notFound({ message: 'Занятие не найдено' })
    }

    return response.ok({ attendees: await listAttendees(groupClass.id) })
  }
}