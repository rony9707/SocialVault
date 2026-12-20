import { Component, inject, input, output, signal } from '@angular/core';
import { DatePipe, NgStyle } from '@angular/common';
import { NotificationService } from '../../../shared/services/notification.service';

@Component({
  selector: 'app-group-access',
  imports: [DatePipe, NgStyle],
  templateUrl: './group-access.html',
  styleUrl: './group-access.css',
})
export class GroupAccess {
  readonly group = input<any>(null);
  readonly isCreator = input(false);
  readonly admins = input<any[]>([]);
  readonly invitations = input<any[]>([]);
  readonly updating = input(false);
  readonly inviteEmail = signal('');
  readonly inviteTokens = signal<string[]>([]);
  readonly openActionsEmail = signal('');
  readonly invite = output<string[]>();
  readonly action = output<{ email: string; action: 'remove' | 'makeadmin' | 'removeadmin' }>();

  private notificationService = inject(NotificationService);

  private isValidEmail(email: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  isAdminEmail(email: string) {
    return this.admins().some((admin) => admin.email === email);
  }

  toggleActions(email: string) {
    this.openActionsEmail.set(this.openActionsEmail() === email ? '' : email);
  }

  runAction(email: string, action: 'remove' | 'makeadmin' | 'removeadmin') {
    this.openActionsEmail.set('');
    this.action.emit({ email, action });
  }

  submitInvite(event: SubmitEvent) {
    event.preventDefault();
    const emails = [
      ...this.inviteTokens(),
      ...this.inviteEmail().split(/[,;\n]/).map((email) => email.trim()).filter(Boolean),
    ];
    if (!emails.length) {
      this.notificationService.error('Please enter an email address to invite.');
      return;
    }
    const validEmails = [...new Set(emails.filter((email) => this.isValidEmail(email)))];
    const invalidEmails = [...new Set(emails.filter((email) => !this.isValidEmail(email)))];
    if (invalidEmails.length) {
      this.notificationService.error(
        `Invalid email${invalidEmails.length === 1 ? '' : 's'}: ${invalidEmails.join(', ')}`,
      );
    }
    if (validEmails.length) this.invite.emit(validEmails);
  }

  onInviteInput(value: string) {
    if (!/[;,]/.test(value)) {
      this.inviteEmail.set(value);
      return;
    }
    const parts = value.split(/[,;]/);
    const completed = parts.slice(0, -1).map((email) => email.trim()).filter(Boolean);
    const valid = completed.filter((email) => this.isValidEmail(email));
    const invalid = completed.filter((email) => !this.isValidEmail(email));
    this.inviteTokens.update((tokens) => [...new Set([...tokens, ...valid])]);
    const draft = parts.at(-1)?.trim() || '';
    this.inviteEmail.set([...invalid, draft].filter(Boolean).join(', '));
  }

  removeToken(email: string) {
    this.inviteTokens.update((tokens) =>
      tokens.filter((token) => token.toLowerCase() !== email.toLowerCase()),
    );
  }

  removeInvites(emails: string[]) {
    const remove = new Set(emails.map((email) => email.toLowerCase()));
    this.inviteTokens.update((tokens) =>
      tokens.filter((email) => !remove.has(email.toLowerCase())),
    );
    if (remove.has(this.inviteEmail().trim().toLowerCase())) {
      this.inviteEmail.set('');
    }
  }

  avatarStyle(email: string) {
    const colors = ['#7559ff', '#2f80ed', '#0f9d78', '#d97706', '#db5a78', '#6d5bd0', '#168aad'];
    let hash = 0;
    for (let i = 0; i < email.length; i++) hash = email.charCodeAt(i) + ((hash << 5) - hash);
    return { background: colors[Math.abs(hash) % colors.length] };
  }
}
