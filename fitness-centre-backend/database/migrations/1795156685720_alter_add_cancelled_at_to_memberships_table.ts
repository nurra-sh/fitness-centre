import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Отмена абонемента админом: запись остаётся в истории, но перестаёт действовать.
 * Пустое значение = абонемент не отменён.
 */
export default class extends BaseSchema {
  protected tableName = 'memberships'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.timestamp('cancelled_at').nullable()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('cancelled_at')
    })
  }
}