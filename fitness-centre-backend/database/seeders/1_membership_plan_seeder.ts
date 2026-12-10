import { BaseSeeder } from '@adonisjs/lucid/seeders'
import MembershipPlan from '#models/membership_plan'

export default class extends BaseSeeder {
  async run() {
    await MembershipPlan.updateOrCreateMany('slug', [
      {
        slug: 'month-1',
        name: '1 месяц',
        durationMonths: 1,
        price: 22000,
        perks: ['Безлимитное посещение зала', 'Раздевалка и душевые', 'Вводная экскурсия по залу'],
        isHighlighted: false,
        includesGroupClasses: false,
        freezeDays: 0,
        sortOrder: 1,
      },
      {
        slug: 'month-3',
        name: '3 месяца',
        durationMonths: 3,
        price: 57000,
        perks: ['Безлимитное посещение зала', 'Групповые занятия', 'Раздевалка и душевые'],
        isHighlighted: false,
        includesGroupClasses: true,
        freezeDays: 14,
        sortOrder: 2,
      },
      {
        slug: 'month-6',
        name: '6 месяцев',
        durationMonths: 6,
        price: 105000,
        perks: ['Безлимитное посещение зала', 'Групповые занятия', '1 гостевой визит для друга'],
        isHighlighted: false,
        includesGroupClasses: true,
        freezeDays: 30,
        sortOrder: 3,
      },
      {
        slug: 'month-12',
        name: '12 месяцев',
        durationMonths: 12,
        price: 190000,
        perks: ['Безлимитное посещение зала', 'Групповые занятия', '3 гостевых визита для друга'],
        isHighlighted: true,
        includesGroupClasses: true,
        freezeDays: 60,
        sortOrder: 4,
      },
    ])
  }
}