import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ClerkService } from '../../shared/services/clerk.service';
import { GroupAccess } from './group-access/group-access';
import { NotificationService } from '../../shared/services/notification.service';
import { PresenceService } from '../../shared/services/presence.service';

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
  private readonly presence = inject(PresenceService);
  readonly group = signal<any>(null);
  readonly isAdmin = signal(false);
  readonly isCreator = signal(false);
  readonly admins = signal<any[]>([]);
  readonly error = signal('');
  readonly inviteEmail = signal('');
  readonly updating = signal(false);
  readonly ownEmail = signal('');

  async runMemberAction(email: string, action: 'remove' | 'makeadmin' | 'removeadmin') {
    await this.modifyAccess(email, action);
  }

  async ngOnInit() {
    await this.clerk.initialize();
    this.ownEmail.set(
      this.clerk.clerk?.user?.primaryEmailAddress?.emailAddress ||
      this.clerk.clerk?.user?.emailAddresses?.[0]?.emailAddress ||
      '',
    );
    const token = await this.clerk.token();
    const id = this.route.snapshot.paramMap.get('id');
    const response = await fetch(`/api/group/${encodeURIComponent(id || '')}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const body = await response.json();
    if (!response.ok) {
      const message = body.message || body.error || 'Unable to open group';
      this.error.set(message);
      this.notifications.error(message);
      if (response.status === 403 || response.status === 404) {
        this.presence.clearRemovedGroup();
        await this.router.navigate(['/dashboard']);
      }
    }
    else {
      this.group.set(body.data);
      this.isAdmin.set(body.isAdmin);
      this.isCreator.set(body.isCreator);
      this.admins.set(body.admins || []);
    }
  }

  async modifyAccess(email: string, action: 'add' | 'remove' | 'makeadmin' | 'removeadmin') {
    const targetEmail = email.trim();
    if (!targetEmail) return;
    this.updating.set(true);
    this.error.set('');
    const token = await this.clerk.token();
    const response = await fetch(
      `/api/group/manageGroupAccess/${encodeURIComponent(this.group()?._id)}/${encodeURIComponent(targetEmail)}/${action}`,
      { method: 'PUT', headers: { Authorization: `Bearer ${token}` } },
    );
    const body = await response.json();
    if (!response.ok) {
      this.error.set(body.message || 'Unable to update access');
      this.notifications.error(body.message || 'Unable to update access');
    } else {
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
    }
    this.updating.set(false);
  }

  async loadGroup() {
    const token = await this.clerk.token();
    const id = this.route.snapshot.paramMap.get('id');
    const response = await fetch(`/api/group/${encodeURIComponent(id || '')}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const body = await response.json();
    if (response.ok) {
      this.group.set(body.data);
      this.isAdmin.set(body.isAdmin);
      this.isCreator.set(body.isCreator);
      this.admins.set(body.admins || []);
    }
  }

  leaveGroup() {
    if (!this.ownEmail()) return;
    void this.modifyAccess(this.ownEmail(), 'remove');
  }

}
