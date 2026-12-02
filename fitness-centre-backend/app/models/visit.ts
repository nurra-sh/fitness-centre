import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import User from '#models/user'

export default class Visit extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare userId: number

  /** День прихода по Алматы (по нему считаем «сегодня» и «один раз в день») */
  @column.date()
  declare visitDate: DateTime

  /** Точное время прихода */
  @column.dateTime()
  declare visitedAt: DateTime

  @column()
  declare createdByAdminId: number | null

  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>

  @belongsTo(() => User, { foreignKey: 'createdByAdminId' })
  declare createdBy: BelongsTo<typeof User>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime
}