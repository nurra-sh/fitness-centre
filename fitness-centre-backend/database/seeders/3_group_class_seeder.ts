import { BaseSeeder } from '@adonisjs/lucid/seeders'
import GroupClass from '#models/group_class'
import User from '#models/user'
import { ClassType } from '#enums/class_enums'
import { RolesEnum } from '#enums/role_enums'
import { weekStart } from '#services/schedule_service'

/** Демо-расписание на текущую и следующую неделю, чтобы календарь не был пустым */
export default class extends BaseSeeder {
  async run() {
    // создаём один раз: повторный запуск сидеров не задублирует занятия
    if (await GroupClass.query().first()) {
      return
    }

    const trainers = await User.query()
      .whereHas('role', (role) => role.where('name', RolesEnum.TRAINER))
      .orderBy('id')
    if (trainers.length === 0) {
      return
    }

    const types = Object.values(ClassType)
    const weekdaySlots = ['08:00', '19:00', '20:30']
    const weekendSlots = ['10:00', '12:00']
    const monday = weekStart() // понедельник текущей недели по Алматы

    const rows = []
    let n = 0
    for (let day = 0; day < 14; day++) {
      const date = monday.plus({ days: day })
      const slots = date.weekday >= 6 ? weekendSlots : weekdaySlots // 6 и 7 = суббота и воскресенье

      for (const time of slots) {
        const [hour, minute] = time.split(':').map(Number)
        const type = types[n % types.length] // виды и тренеры идут по кругу
        rows.push({
          type,
          trainerId: trainers[n % trainers.length].id,
          startsAt: date.set({ hour, minute }),
          durationMinutes: type === ClassType.STRETCHING ? 45 : 60,
          capacity: 12,
        })
        n++
      }
    }

    await GroupClass.createMany(rows)
  }
}