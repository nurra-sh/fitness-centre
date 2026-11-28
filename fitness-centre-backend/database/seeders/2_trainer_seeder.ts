import { BaseSeeder } from '@adonisjs/lucid/seeders'
import Role from '#models/role'
import User from '#models/user'
import { RolesEnum } from '#enums/role_enums'

/** 4 тренера для расписания. Пароль у всех один, для входа на защите: Trainer123! */
export default class extends BaseSeeder {
  async run() {
    const role = await Role.findByOrFail('name', RolesEnum.TRAINER)

    const trainers = [
      { email: 'trainer1@ironpulse.kz', fullName: 'Цой Вадим', phone: '+77015550101', bio: 'Йога и стретчинг, 6 лет опыта' },
      { email: 'trainer2@ironpulse.kz', fullName: 'Дауренбеков Азамат', phone: '+77015550102', bio: 'Функциональный тренинг, 8 лет опыта' },
      { email: 'trainer3@ironpulse.kz', fullName: 'Мураткызы Айым', phone: '+77015550103', bio: 'Пилатес и стретчинг, 5 лет опыта' },
      { email: 'trainer4@ironpulse.kz', fullName: 'Ален Искаков', phone: '+77015550104', bio: 'Зумба и функциональный тренинг, 4 года опыта' },
    ]

    await User.updateOrCreateMany(
      'email',
      trainers.map((trainer) => ({
        ...trainer,
        password: 'Trainer123!',
        roleId: role.id,
        isActive: true,
        mustChangePassword: false,
      }))
    )
  }
}