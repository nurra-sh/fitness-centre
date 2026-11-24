import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { CLUB } from '../../core/constants/club.constants';

@Component({
  selector: 'app-contact-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './contact-page.html',
  styleUrl: './contact-page.scss',
})
export class ContactPage {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly messageService = inject(MessageService);

  readonly club = CLUB;

  // action есть у строки, если рядом нужна кнопка (пока все кнопки — заглушки)
  readonly contacts = [
    {
      label: 'Телефон',
      value: CLUB.phone,
      action: 'Позвонить',
      icon: 'M5 4h3l2 5-2.5 1.5a11 11 0 005 5L14 13l5 2v3a2 2 0 01-2 2A15 15 0 013 6a2 2 0 012-2z',
    },
    { label: 'Почта', value: CLUB.email, action: 'Написать', icon: 'M3 6h18v12H3zM3 7l9 6 9-6' },
    {
      label: 'Адрес',
      value: CLUB.address,
      action: 'Маршрут',
      icon: 'M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
    },
    {
      label: 'Часы работы',
      value: CLUB.hours.map((item) => `${item.days} ${item.time}`).join('\n'),
      action: null,
      icon: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
    },
  ];

  readonly form = this.formBuilder.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    contact: ['', [Validators.required, Validators.minLength(5)]],
    message: ['', [Validators.required, Validators.minLength(5)]],
  });

  /** Заглушка для кнопок, которые пока ничего не делают (звонок, почта, маршрут, 2ГИС) */
  soon() {
    this.messageService.add({ key: 'app', severity: 'info', summary: 'Скоро', detail: 'Эта функция появится позже' });
  }

  /** Заглушка формы: проверяем поля, но никуда не отправляем (бэкенда для сообщений пока нет) */
  send() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.messageService.add({
      key: 'app',
      severity: 'success',
      summary: 'Спасибо!',
      detail: 'Форма пока работает в демо-режиме, сообщение не отправлено',
    });
    this.form.reset();
  }
}