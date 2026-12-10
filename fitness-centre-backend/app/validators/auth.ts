import vine from '@vinejs/vine'
import { normalizePhone } from '#services/phone_service'

// Проверяет номер и сохраняет его в едином виде +7XXXXXXXXXX
export const phoneRule = vine.createRule((value, _options, field) => {
  if (typeof value !== 'string') {
    return
  }

  const normalized = normalizePhone(value)
  if (!normalized) {
    field.report('Введите номер в формате +7 XXX XXX XX XX', 'phone', field)
    return
  }

  field.mutate(normalized, field)
})

export const loginValidator = vine.compile(
  vine.object({
    email: vine.string().email().normalizeEmail(),
    password: vine.string(),
  })
)

export const registerValidator = vine.compile(
  vine.object({
    email: vine
      .string()
      .trim()
      .email()
      .normalizeEmail()
      .unique(async (db, value) => {
        const matchedUser = await db.from('users').select('id').where('email', value).first()
        return !matchedUser
      }),
    password: vine
      .string()
      .trim()
      .minLength(8)
      .maxLength(128)
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/)
      .confirmed(),
    fullName: vine.string().trim(),
    phone: vine.string().trim().use(phoneRule()),
  })


)
const newPasswordRule = () =>
  vine
    .string()
    .trim()
    .minLength(8)
    .maxLength(128)
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/)

export const changePasswordValidator = vine.compile(
  vine.object({
    currentPassword: vine.string(),
    password: newPasswordRule().confirmed(),
  })
)

/** Профиль: свои ФИО и телефон; bio (описание для «О нас») сохраняется только у тренера */
export const updateProfileValidator = vine.compile(
  vine.object({
    fullName: vine.string().trim().minLength(2).maxLength(100),
    phone: vine.string().trim().use(phoneRule()),
    bio: vine.string().trim().maxLength(300).nullable().optional(),
  })
)