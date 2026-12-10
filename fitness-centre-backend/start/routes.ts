/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import AuthController from '#controllers/auth_controller'
import router from '@adonisjs/core/services/router'
import { middleware } from './kernel.js'
import { RolesEnum } from '#enums/role_enums'
import PlansController from '#controllers/plans_controller'
import MembershipsController from '#controllers/memberships_controller'
import WebhooksController from '#controllers/webhooks_controller'
import AdminDashboardsController from '#controllers/admin_dashboards_controller'
import AdminMembersController from '#controllers/admin_members_controller'
import ScheduleController from '#controllers/schedule_controller'
import AdminClassesController from '#controllers/admin_classes_controller'
import BookingsController from '#controllers/bookings_controller'
import TrainerClassesController from '#controllers/trainer_classes_controller'
import AdminVisitsController from '#controllers/admin_visits_controller'

router.get('/', async () => {
  return {
    hello: 'world',
  }
})
router.group(() => {
  router.group(() => {
    router.post('login', [AuthController, 'login'])
    router.post('register', [AuthController, 'register'])
    router.get('/me', [AuthController, 'me']).use(middleware.auth({ guards: ['api'] }))
    router.post('change-password', [AuthController, 'changePassword']).use(middleware.auth({ guards: ['api'] }))
    router.put('profile', [AuthController, 'updateProfile']).use(middleware.auth({ guards: ['api'] }))
    router.post('logout', [AuthController, 'logout']).use(middleware.auth({ guards: ['api'] }))

  }).prefix('auth')
  router.get('plans', [PlansController, 'index'])
  router.get('schedule', [ScheduleController, 'index'])
  router.get('trainers', [ScheduleController, 'trainers'])
  router
    .group(() => {
      router.get('me', [MembershipsController, 'me'])
      router.post('purchase', [MembershipsController, 'purchase'])
      router.post(':id/freeze', [MembershipsController, 'freeze']).where('id', router.matchers.number())
    })
    .prefix('memberships')
    .use(middleware.auth({ guards: ['api'] }))
  // запись на групповые занятия: только посетители (роль USER), не админ и не тренер
  router
    .group(() => {
      router.get('bookings/me', [BookingsController, 'me'])
      router.post('classes/:id/book', [BookingsController, 'book']).where('id', router.matchers.number())
      router.delete('classes/:id/book', [BookingsController, 'cancel']).where('id', router.matchers.number())
    })
    .use([middleware.auth({ guards: ['api'] }), middleware.role([RolesEnum.USER])])
  // вызывается самим Stripe, без токена пользователя: подлинность проверяется по подписи
  router.post('webhooks/stripe', [WebhooksController, 'stripe'])
}).prefix('/api/v1')
// Админские маршруты: сначала проверка токена, потом проверка роли
router
  .group(() => {
    router.get('ping', async () => ({ message: 'pong, у вас права администратора' }))
    router.get('dashboard-stats', [AdminDashboardsController, 'stats'])
    router.get('members', [AdminMembersController, 'index'])
    router.post('members', [AdminMembersController, 'store'])
    // карточка мембера и действия; id только числом
    router
      .group(() => {
        router.get('', [AdminMembersController, 'show'])
        router.put('', [AdminMembersController, 'update'])
        router.post('memberships', [AdminMembersController, 'issueMembership'])
        router.post('memberships/:membershipId/cancel', [AdminMembersController, 'cancelMembership'])
        router.post('reset-password', [AdminMembersController, 'resetPassword'])
        router.post('block', [AdminMembersController, 'block'])
        router.post('unblock', [AdminMembersController, 'unblock'])
        router.post('visits', [AdminVisitsController, 'store'])
      })
      .prefix('members/:id')
      .where('id', router.matchers.number())

    router.post('classes', [AdminClassesController, 'store'])
    router
      .post('classes/:id/cancel', [AdminClassesController, 'cancel'])
      .where('id', router.matchers.number())
    router
      .get('classes/:id/bookings', [AdminClassesController, 'bookings'])
      .where('id', router.matchers.number())

    // посещения зала
    router.get('visits/today', [AdminVisitsController, 'today'])
    router.delete('visits/:id', [AdminVisitsController, 'destroy']).where('id', router.matchers.number())
  })

  .prefix('/api/v1/admin')
  .use([middleware.auth({ guards: ['api'] }), middleware.role([RolesEnum.ADMIN])])


// Кабинет тренера: только его занятия и кто на них записан
router
  .group(() => {
    router.get('classes', [TrainerClassesController, 'index'])
    router
      .get('classes/:id/bookings', [TrainerClassesController, 'bookings'])
      .where('id', router.matchers.number())
  })
  .prefix('/api/v1/trainer')
  .use([middleware.auth({ guards: ['api'] }), middleware.role([RolesEnum.TRAINER])])