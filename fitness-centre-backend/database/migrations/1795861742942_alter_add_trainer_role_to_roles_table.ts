import { BaseSchema } from '@adonisjs/lucid/schema'

/** Третья роль: тренер. Тренеры ведут групповые занятия и входят на сайт, как обычные пользователи */
export default class extends BaseSchema {
  protected tableName = 'roles'

  async up() {
    this.defer(async (db) => {
      await db.table(this.tableName).insert({ id: 3, name: 'TRAINER', description: 'Тренер', created_at: new Date() })
      await db.rawQuery(
        `SELECT setval(pg_get_serial_sequence('roles', 'id'), (SELECT MAX(id) FROM roles))`
      )
    })
  }

  async down() {
    this.defer(async (db) => {
      // тренеры становятся обычными пользователями, иначе роль не удалить из-за внешнего ключа
      await db.from('users').where('role_id', 3).update({ role_id: 1 })
      await db.from(this.tableName).where('name', 'TRAINER').delete()
    })
  }
}