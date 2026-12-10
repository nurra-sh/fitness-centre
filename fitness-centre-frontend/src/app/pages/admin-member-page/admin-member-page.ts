import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { SelectModule } from 'primeng/select';
import { SelectButtonModule } from 'primeng/selectbutton';
import { TagModule } from 'primeng/tag';
import { finalize, Observable } from 'rxjs';
import { AdminMembersApi } from '../../modules/admin/services/admin-members-api';
import { MemberDetails, MembershipRowStatus, OfflinePaymentMethod } from '../../modules/admin/types/admin.types';
import { formatCardNumber, formatDate, pluralDays } from '../../modules/memberships/utils/memberships.utils';
import { PlansApi } from '../../modules/plans/services/plans-api';
import { Confirm } from '../../shared/services/confirm';
import { formatTenge } from '../../modules/plans/utils/plans.utils';

type TagSeverity = 'success' | 'warn' | 'info' | 'danger' | 'secondary';

const MEMBERSHIP_STATUS: Record<MembershipRowStatus, { label: string; severity: TagSeverity }> = {
  active: { label: 'Действует', severity: 'success' },
  upcoming: { label: 'Ещё не начался', severity: 'info' },
  expired: { label: 'Закончился', severity: 'secondary' },
  cancelled: { label: 'Отменён', severity: 'danger' },
};

const PAYMENT_METHOD: Record<string, string> = { debit_card: 'Карта (Stripe)', kaspi: 'Kaspi', cash: 'Наличные' };
const PAYMENT_STATUS: Record<string, string> = { pending: 'Ожидает', paid: 'Оплачен', confirmed: 'Подтверждён', cancelled: 'Отменён' };

@Component({
  selector: 'app-admin-member-page',
  imports: [DatePipe, ReactiveFormsModule, RouterLink, ButtonModule, MessageModule, SelectModule, SelectButtonModule, TagModule],
  templateUrl: './admin-member-page.html',
  styleUrl: './admin-member-page.scss',
})
export class AdminMemberPage {
  private readonly api = inject(AdminMembersApi);
  private readonly confirm = inject(Confirm);
  private readonly messageService = inject(MessageService);

  readonly memberId = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  readonly details = signal<MemberDetails | null>(null);
  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly busy = signal(false); // идёт действие: кнопки блокируются, двойной клик не пройдёт
  readonly temporaryPassword = signal<string | null>(null);
  readonly copied = signal(false);

  readonly planOptions = signal<{ label: string; value: number }[]>([]);
  readonly paymentOptions: { label: string; value: OfflinePaymentMethod }[] = [
    { label: 'Kaspi', value: 'kaspi' },
    { label: 'Наличные', value: 'cash' },
  ];

  readonly issueForm = new FormGroup({
    planId: new FormControl<number | null>(null, [Validators.required]),
    paymentMethod: new FormControl<OfflinePaymentMethod | null>(null, [Validators.required]),
  });

  readonly formatCardNumber = formatCardNumber;
  readonly formatDate = formatDate;
  readonly pluralDays = pluralDays;
  readonly membershipStatus = MEMBERSHIP_STATUS;
  readonly paymentMethod = PAYMENT_METHOD;
  readonly paymentStatus = PAYMENT_STATUS;

  constructor() {
    this.load();

    inject(PlansApi)
      .getPlans()
      .pipe(takeUntilDestroyed())
      .subscribe((plans) =>
        this.planOptions.set(plans.map((plan) => ({ label: `${plan.name}, ${formatTenge(plan.price)}`, value: plan.id })))
      );
  }

  load() {
    this.api.getMember(this.memberId).subscribe({
      next: (details) => {
        this.details.set(details);
        this.loading.set(false);
      },
      error: () => {
        this.notFound.set(true);
        this.loading.set(false);
      },
    });
  }

  issueMembership() {
    if (this.issueForm.invalid) {
      this.issueForm.markAllAsTouched();
      return;
    }
    const { planId, paymentMethod } = this.issueForm.getRawValue();
    this.run(this.api.issueMembership(this.memberId, { planId: planId!, paymentMethod: paymentMethod! }), () =>
      this.issueForm.reset()
    );
  }

  async cancelMembership(membershipId: number, planName: string) {
    if (await this.confirm.ask(`Отменить абонемент «${planName}»? Он перестанет действовать, но останется в истории.`)) {
      this.run(this.api.cancelMembership(this.memberId, membershipId));
    }
  }

  async resetPassword() {
    if (!(await this.confirm.ask('Сбросить пароль? Пользователь выйдет со всех устройств и войдёт по новому временному паролю.'))) {
      return;
    }
    this.busy.set(true);
    this.api
      .resetPassword(this.memberId)
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe((response) => {
        this.copied.set(false);
        this.temporaryPassword.set(response.temporaryPassword);
        this.load();
      });
  }

  async toggleBlocked() {
    const blocked = !this.details()?.member.isActive;
    const question = blocked
      ? 'Разблокировать пользователя? Он снова сможет входить на сайт и в клуб.'
      : 'Заблокировать пользователя? Он сразу выйдет со всех устройств, а при проверке карты будет отказ.';
    if (await this.confirm.ask(question)) {
      this.run(this.api.setBlocked(this.memberId, !blocked));
    }
  }

  copyPassword() {
    const password = this.temporaryPassword();
    if (password) {
      navigator.clipboard?.writeText(password).then(() => this.copied.set(true));
    }
  }

  /** Выполнить действие: показать сообщение сервера и перезагрузить карточку */
  private run(request: Observable<{ message: string }>, onSuccess?: () => void) {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    request.pipe(finalize(() => this.busy.set(false))).subscribe((response) => {
      this.messageService.add({ key: 'app', severity: 'success', summary: 'Готово', detail: response.message });
      onSuccess?.();
      this.load();
    });
  }
}