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
  readonly openActionsEmail = signal('');
  readonly invite = output<string>();
  readonly action = output<{ email: string; action: 'remove' | 'makeadmin' | 'removeadmin' }>();

  private notificationService = inject(NotificationService);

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
    if(this.inviteEmail() === ''){
      this.notificationService.error('Please enter an email address to invite.');
    };
    event.preventDefault();
    const email = this.inviteEmail().trim();
    if (email) this.invite.emit(email);
  }

  avatarStyle(email: string) {
    const colors = ['#7559ff', '#2f80ed', '#0f9d78', '#d97706', '#db5a78', '#6d5bd0', '#168aad'];
    let hash = 0;
    for (let i = 0; i < email.length; i++) hash = email.charCodeAt(i) + ((hash << 5) - hash);
    return { background: colors[Math.abs(hash) % colors.length] };
  }
}
