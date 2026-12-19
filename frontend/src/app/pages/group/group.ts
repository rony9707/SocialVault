import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ClerkService } from '../../shared/services/clerk.service';
import { GroupAccess } from './group-access/group-access';
import { NotificationService } from '../../shared/services/notification.service';
import { GroupAccessAction, GroupService } from '../../shared/services/group.service';
import { firstValueFrom } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-group',
  imports: [GroupAccess],
  templateUrl: './group.html',
  styleUrl: './group.css',
})
export class GroupComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly clerk = inject(ClerkService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  private readonly groupService = inject(GroupService);
  readonly group = signal<any>(null);
  readonly isAdmin = signal(false);
  readonly isCreator = signal(false);
  readonly admins = signal<any[]>([]);
  readonly error = signal('');
  readonly inviteEmail = signal('');
  readonly updating = signal(false);
  readonly ownEmail = signal('');

  async runMemberAction(email: string, action: Exclude<GroupAccessAction, 'add'>) {
    await this.modifyAccess(email, action);
  }

  async ngOnInit() {
    await this.clerk.initialize();
    this.ownEmail.set(
      this.clerk.clerk?.user?.primaryEmailAddress?.emailAddress ||
        this.clerk.clerk?.user?.emailAddresses?.[0]?.emailAddress ||
        '',
    );
    const body = this.route.snapshot.data['group'];
    if (!body) return;
    this.group.set(body.data);
    this.isAdmin.set(body.isAdmin);
    this.isCreator.set(body.isCreator);
    this.admins.set(body.admins || []);
  }

  async modifyAccess(email: string, action: GroupAccessAction) {
    const targetEmail = email.trim();
    if (!targetEmail) return;
    this.error.set('');
    try {
      this.updating.set(true);
      const token = await this.clerk.token();
      await firstValueFrom(
        this.groupService.modifyAccess(this.group()?._id, targetEmail, action, token),
      );
      await this.loadGroup();
      this.inviteEmail.set('');
      const messages: Record<string, string> = {
        add: `Invitation sent to ${email}`,
        remove:
          email === this.ownEmail()
            ? `You left ${this.group()?.name || 'the group'}`
            : `${email} was removed from the group`,
        makeadmin: `${email} is now an admin`,
        removeadmin: `${email} is no longer an admin`,
      };
      this.notifications.success(messages[action]);
      if (action === 'remove' && email === this.ownEmail()) {
        await this.router.navigate(['/dashboard']);
      }
      this.updating.set(false);
    } catch (error) {
      this.updating.set(false);
      const httpError = error as HttpErrorResponse;
      const message =
        httpError.error?.message || httpError.error?.error || 'Unable to update access';
      this.error.set(message);
      this.notifications.error(message);
    }
  }

  async loadGroup() {
    const token = await this.clerk.token();
    const id = this.route.snapshot.paramMap.get('id') || '';
    try {
      const body = await firstValueFrom(this.groupService.getGroup(id, token));
      this.group.set(body.data);
      this.isAdmin.set(body.isAdmin);
      this.isCreator.set(body.isCreator);
      this.admins.set(body.admins || []);
    } catch (error) {
      const httpError = error as HttpErrorResponse;
      this.notifications.error(
        httpError.error?.message || httpError.error?.error || 'Unable to refresh group',
      );
    }
  }

  leaveGroup() {
    if (!this.ownEmail()) return;
    void this.modifyAccess(this.ownEmail(), 'remove');
  }
}
