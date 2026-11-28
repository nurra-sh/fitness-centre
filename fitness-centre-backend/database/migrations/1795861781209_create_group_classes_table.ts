import { BaseSchema } from '@adonisjs/lucid/schema'
import { ClassType } from '#enums/class_enums'

/** Групповые занятия в расписании. Каждое занятие разовое: дата и время конкретные */
export default class extends BaseSchema {
  protected tableName = 'group_classes'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.enum('type', Object.values(ClassType)).notNullable() // йога, пилатес и т.д.
      table
        .integer('trainer_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('RESTRICT')
      table.timestamp('starts_at').notNullable() // дата и время начала
      table.integer('duration_minutes').unsigned().notNullable()
      table.integer('capacity').unsigned().notNullable() // сколько человек можно записать
      table.timestamp('cancelled_at').nullable() // отменено админом (null = занятие в силе)

      table.timestamp('created_at').nullable()
      table.timestamp('updated_at').nullable()

      table.index(['starts_at'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}