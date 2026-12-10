import { DateTime } from 'luxon'
import hash from '@adonisjs/core/services/hash'
import { compose } from '@adonisjs/core/helpers'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import { DbAccessTokensProvider } from '@adonisjs/auth/access_tokens'
import Role from '#models/role'

const AuthFinder = withAuthFinder(() => hash.use('scrypt'), {
  uids: ['email'],
  passwordColumnName: 'password',
})

export default class User extends compose(BaseModel, AuthFinder) {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare fullName: string | null

  @column()
  declare email: string

  @column({ serializeAs: null })
  declare password: string

  @column()
  declare roleId: number

  @column()
  declare phone: string | null

  // ИИН никогда не попадает в JSON-ответы автоматически: админка отдаёт его только явно
  @column({ serializeAs: null })
  declare iin: string | null

  @column()
  declare cardNumber: string | null

  @column()
  declare isActive: boolean

  @column()
  declare mustChangePassword: boolean

  @column()
  declare createdByAdminId: number | null

  /** Описание тренера для «О нас» (у обычных пользователей null) */
  @column()
  declare bio: string | null

  @belongsTo(() => Role)
  declare role: BelongsTo<typeof Role>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null

  // токен входа живёт 30 дней, потом нужно войти заново
  static accessTokens = DbAccessTokensProvider.forModel(User, { expiresIn: '30 days' })
}