import type { HttpContext } from '@adonisjs/core/http'
import {
  createMemberValidator,
  issueMembershipValidator,
  membersIndexValidator,
  updateMemberValidator,
} from '#validators/admin_member'
import {
  cancelMembership,
  createMember,
  getMemberDetails,
  issueMembership,
  listMembers,
  resetMemberPassword,
  setMemberActive,
  updateMember,
} from '#services/admin_member_service'

export default class AdminMembersController {
  /**
   * GET /admin/members?page=&perPage=&search=&status=
   * Список мемберов: поиск по имени, почте, телефону, номеру карты, фильтр по статусу абонемента.
   */
  async index({ request, response }: HttpContext) {
    const { page, perPage, search, status } = await request.validateUsing(membersIndexValidator)

    const members = await listMembers({
      page: page ?? 1,
      perPage: perPage ?? 10,
      search: search || undefined,
      status,
    })

    return response.ok(members)
  }
    /**
   * POST /admin/members
   * Админ создаёт мембера (и по желанию сразу выдаёт абонемент за Kaspi или наличные).
   * Временный пароль возвращается только в этом ответе: в базе он хранится лишь в виде хэша.
   */
  async store({ auth, request, response }: HttpContext) {
    const admin = auth.getUserOrFail()
    const payload = await request.validateUsing(createMemberValidator)

    let result
    try {
      result = await createMember(payload, admin.id)
    } catch (error) {
      // два одинаковых запроса одновременно (двойной клик): валидатор проверил почту до того,
      // как первый запрос её записал, и второй упирается в уникальный индекс базы
      const pgError = error as { code?: string; constraint?: string }
      if (pgError.code === '23505') {
        const field = String(pgError.constraint).includes('iin') ? 'iin' : 'email'
        return response.unprocessableEntity({
          errors: [{ field, message: 'Такой мембер уже создан' }],
        })
      }
      throw error
    }

    if (!result.ok) {
      return response.notFound({ message: 'Абонемент не найден' })
    }

    return response.created({
      member: {
        id: result.member.id,
        fullName: result.member.fullName,
        email: result.member.email,
        phone: result.member.phone,
        cardNumber: result.member.cardNumber ?? null, // без оплаты карты ещё нет
      },
      membership: result.membership,
      temporaryPassword: result.temporaryPassword,
    })
  }
    /** GET /admin/members/:id: карточка мембера */
  async show({ params, response }: HttpContext) {
    const details = await getMemberDetails(Number(params.id))
    if (!details) {
      return response.notFound({ message: 'Пользователь не найден' })
    }
    return response.ok(details)
  }

  /** PUT /admin/members/:id: редактирование ФИО, почты, телефона, ИИН */
  async update({ params, request, response }: HttpContext) {
    const memberId = Number(params.id)
    const payload = await request.validateUsing(updateMemberValidator, { meta: { memberId } })

    const member = await updateMember(memberId, payload)
    if (!member) {
      return response.notFound({ message: 'Пользователь не найден' })
    }
    return response.ok({ message: 'Данные сохранены' })
  }

  /** POST /admin/members/:id/memberships: выдать или продлить абонемент (Kaspi или наличные) */
  async issueMembership({ auth, params, request, response }: HttpContext) {
    const payload = await request.validateUsing(issueMembershipValidator)
    const result = await issueMembership(Number(params.id), payload, auth.getUserOrFail().id)

    switch (result) {
      case 'not_found':
        return response.notFound({ message: 'Пользователь не найден' })
      case 'plan_not_found':
        return response.notFound({ message: 'Абонемент не найден' })
      case 'blocked':
        return response.conflict({ message: 'Пользователь заблокирован: сначала разблокируйте' })
      case 'duplicate':
        return response.conflict({ message: 'Этот абонемент только что оформлен' })
      default:
        return response.created({ message: 'Абонемент оформлен' })
    }
  }

  /** POST /admin/members/:id/memberships/:membershipId/cancel: отменить абонемент */
  async cancelMembership({ params, response }: HttpContext) {
    const result = await cancelMembership(Number(params.id), Number(params.membershipId))

    if (result === 'not_found') {
      return response.notFound({ message: 'Абонемент не найден' })
    }
    if (result === 'already_finished') {
      return response.conflict({ message: 'Абонемент уже закончился или отменён' })
    }
    return response.ok({ message: 'Абонемент отменён' })
  }

  /** POST /admin/members/:id/reset-password: новый временный пароль (показывается один раз) */
  async resetPassword({ params, response }: HttpContext) {
    const temporaryPassword = await resetMemberPassword(Number(params.id))
    if (!temporaryPassword) {
      return response.notFound({ message: 'Пользователь не найден' })
    }
    return response.ok({ temporaryPassword })
  }

  /** POST /admin/members/:id/block и /unblock */
  async block({ params, response }: HttpContext) {
    const member = await setMemberActive(Number(params.id), false)
    if (!member) {
      return response.notFound({ message: 'Пользователь не найден' })
    }
    return response.ok({ message: 'Пользователь заблокирован' })
  }

  async unblock({ params, response }: HttpContext) {
    const member = await setMemberActive(Number(params.id), true)
    if (!member) {
      return response.notFound({ message: 'Пользователь не найден' })
    }
    return response.ok({ message: 'Пользователь разблокирован' })
  }
}