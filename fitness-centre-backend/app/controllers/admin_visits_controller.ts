import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import { checkIn, deleteVisit, todayVisits } from '#services/visit_service'

export default class AdminVisitsController {
  /** POST /admin/members/:id/visits — отметить приход */
  async store({ auth, params, response }: HttpContext) {
    const admin = auth.getUserOrFail()
    const result = await checkIn(Number(params.id), admin.id)

    switch (result.status) {
      case 'not_found':
        return response.notFound({ message: 'Пользователь не найден' })
      case 'blocked':
        return response.conflict({ message: 'Пользователь заблокирован' })
      case 'no_membership':
        return response.conflict({ message: 'Нет действующего абонемента на сегодня' })
      case 'frozen':
        return response.conflict({
          message: `Абонемент заморожен до ${DateTime.fromISO(result.until).toFormat('dd.LL.yyyy')}`,
        })
      case 'already':
        return response.conflict({ message: `Уже отмечен сегодня в ${result.time}` })
      default:
        return response.created({ message: `Приход отмечен в ${result.time}`, time: result.time })
    }
  }

  /** GET /admin/visits/today — кто пришёл сегодня */
  async today({ response }: HttpContext) {
    return response.ok({ visits: await todayVisits() })
  }

  /** DELETE /admin/visits/:id — удалить ошибочную отметку (только сегодняшнюю) */
  async destroy({ params, response }: HttpContext) {
    const result = await deleteVisit(Number(params.id))

    switch (result) {
      case 'not_found':
        return response.notFound({ message: 'Отметка не найдена' })
      case 'not_today':
        return response.conflict({ message: 'Удалить можно только сегодняшнюю отметку' })
      default:
        return response.ok({ message: 'Отметка удалена' })
    }
  }
}