import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import { ClassType } from '#enums/class_enums'
import ClassBooking from './class_booking.js'
import User from '#models/user'

export default class GroupClass extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare type: ClassType

  @column()
  declare trainerId: number

  @column.dateTime()
  declare startsAt: DateTime

  @column()
  declare durationMinutes: number

  @column()
  declare capacity: number

  /** Когда админ отменил занятие (null = занятие в силе) */
  @column.dateTime()
  declare cancelledAt: DateTime | null

  @belongsTo(() => User, { foreignKey: 'trainerId' })
  declare trainer: BelongsTo<typeof User>

  @hasMany(() => ClassBooking)
  declare bookings: HasMany<typeof ClassBooking>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null
}