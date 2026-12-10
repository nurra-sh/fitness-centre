import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Заморозка абонемента. Период хранится в самом абонементе (заморозка одна на абонемент),
 * а у тарифа появляется лимит дней заморозки (значения ставит сидер тарифов, 0 = нельзя).
 */
export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('memberships', (table) => {
      table.date('frozen_from').nullable() // первый день заморозки
      table.date('frozen_until').nullable() // последний день заморозки, включительно
    })

    this.schema.alterTable('membership_plans', (table) => {
      table.integer('freeze_days').notNullable().defaultTo(0)
    })
  }

  async down() {
    this.schema.alterTable('memberships', (table) => {
      table.dropColumn('frozen_from')
      table.dropColumn('frozen_until')
    })

    this.schema.alterTable('membership_plans', (table) => {
      table.dropColumn('freeze_days')
    })
  }
}