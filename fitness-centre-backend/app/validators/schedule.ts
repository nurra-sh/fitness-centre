import vine from '@vinejs/vine'
import { ClassType } from '#enums/class_enums'

/** ?week=2026-11-23 — любой день нужной недели; без параметра — текущая неделя */
export const scheduleQueryValidator = vine.compile(
  vine.object({
    week: vine.date({ formats: ['YYYY-MM-DD'] }).optional(),
  })
)

export const createClassValidator = vine.compile(
  vine.object({
    type: vine.enum(Object.values(ClassType)),
    trainerId: vine.number().withoutDecimals().min(1),
    date: vine.date({ formats: ['YYYY-MM-DD'] }),
    time: vine.string().trim().regex(/^([01]\d|2[0-3]):[0-5]\d$/), // 08:00 … 23:59
    durationMinutes: vine.number().in([45, 60, 90]),
    capacity: vine.number().withoutDecimals().min(1).max(50),
  })
)