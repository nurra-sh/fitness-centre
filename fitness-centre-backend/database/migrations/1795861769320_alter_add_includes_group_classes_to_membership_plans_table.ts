import { BaseSchema } from '@adonisjs/lucid/schema'

/** Входят ли групповые занятия в тариф (значения ставит сидер тарифов) */
export default class extends BaseSchema {
  protected tableName = 'membership_plans'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.boolean('includes_group_classes').notNullable().defaultTo(false)
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('includes_group_classes')
    })
  }
}