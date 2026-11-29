import type { HttpContext } from '@adonisjs/core/http'
import { bookClass, cancelBooking, groupAccessPeriods, myBookings } from '#services/booking_service'

export default class BookingsController {
  /** GET /bookings/me — мои будущие записи и периоды, когда можно записываться */
  async me({ auth, response }: HttpContext) {
    const user = auth.getUserOrFail()

    return response.ok({
      bookings: await myBookings(user.id),
      groupAccess: await groupAccessPeriods(user.id),
    })
  }

  /** POST /classes/:id/book — записаться на занятие */
  async book({ auth, params, response }: HttpContext) {
    const user = auth.getUserOrFail()
    const result = await bookClass(user.id, Number(params.id))

    switch (result) {
      case 'not_found':
        return response.notFound({ message: 'Занятие не найдено' })
      case 'cancelled':
        return response.conflict({ message: 'Занятие отменено' })
      case 'started':
        return response.conflict({ message: 'Занятие уже началось' })
      case 'no_membership':
        return response.forbidden({
          message: 'Нужен абонемент на 3, 6 или 12 месяцев, который действует в день занятия',
        })
      case 'already_booked':
        return response.conflict({ message: 'Вы уже записаны на это занятие' })
      case 'full':
        return response.conflict({ message: 'Свободных мест нет' })
      default:
        return response.created({ message: 'Вы записаны на занятие' })
    }
  }

  /** DELETE /classes/:id/book — отменить свою запись */
  async cancel({ auth, params, response }: HttpContext) {
    const user = auth.getUserOrFail()
    const result = await cancelBooking(user.id, Number(params.id))

    switch (result) {
      case 'not_found':
        return response.notFound({ message: 'Занятие не найдено' })
      case 'started':
        return response.conflict({ message: 'Занятие уже началось, отменить запись нельзя' })
      case 'not_booked':
        return response.notFound({ message: 'Вы не записаны на это занятие' })
      default:
        return response.ok({ message: 'Запись отменена' })
    }
  }
}