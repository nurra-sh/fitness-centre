import { BaseSchema } from '@adonisjs/lucid/schema'

/** Короткое описание тренера для страницы «О нас». У обычных пользователей пусто */
export default class extends BaseSchema {
  protected tableName = 'users'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.string('bio', 255).nullable()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('bio')
    })
  }
}