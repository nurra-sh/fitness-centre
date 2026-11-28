import { BaseSchema } from '@adonisjs/lucid/schema'

/** Записи на групповые занятия (запись и отмена появятся в следующем шаге) */
export default class extends BaseSchema {
  protected tableName = 'class_bookings'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table
        .integer('group_class_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('group_classes')
        .onDelete('CASCADE')
      table
        .integer('user_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')
      table.timestamp('created_at').nullable()

      // один человек записывается на одно занятие только один раз
      table.unique(['group_class_id', 'user_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}