import { BaseSchema } from '@adonisjs/lucid/schema'

/** Посещения зала: админ отмечает приход после проверки карты */
export default class extends BaseSchema {
  protected tableName = 'visits'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table
        .integer('user_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')
      table.date('visit_date').notNullable() // день прихода по Алматы
      table.timestamp('visited_at').notNullable() // точное время прихода
      table
        .integer('created_by_admin_id') // какой админ отметил
        .unsigned()
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('SET NULL')
      table.timestamp('created_at').nullable()

      // один приход в день: второй раз за день отметить нельзя (даже двойным кликом)
      table.unique(['user_id', 'visit_date'])
      table.index(['visit_date'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}