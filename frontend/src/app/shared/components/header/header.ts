import { Component, effect, signal } from '@angular/core';
import { inject } from '@angular/core';
import { ClerkService } from '../../services/clerk.service';
import { Router, RouterLink } from '@angular/router';
import { PresenceService } from '../../services/presence.service';
import { NotificationService } from '../../services/notification.service';
import { GroupNotifications } from './group-notifications/group-notifications';

@Component({
  imports: [RouterLink, GroupNotifications],
  selector: 'app-header',
  styleUrl: './header.css',
  templateUrl: './header.html',
})
export class Header {
  protected readonly title = signal('SocialVault');
  public clerk = inject(ClerkService);
  private readonly router = inject(Router);
  public readonly presence = inject(PresenceService);
  private readonly notifications = inject(NotificationService);
  readonly notificationsOpen = signal(false);
  private notificationSetupStarted = false;

  constructor() {
    effect(() => {
      if (this.clerk.signedIn()) void this.setupNotifications();
    });
    effect(() => {
      const removed = this.presence.groupRemoved();
      if (!removed) return;
      this.notifications.error(`You were removed from ${removed.groupName}`);
      if (this.router.url.startsWith('/groups/')) {
        void this.router.navigate(['/dashboard']);
      }
    });
  }

  async setupNotifications() {
    if (this.notificationSetupStarted) return;
    this.notificationSetupStarted = true;
    await this.presence.connect(this.clerk);
    const token = await this.clerk.token();
    const response = await fetch('/api/group/userNotifications', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (response.ok) {
      const body = await response.json();
      this.presence.setPendingInvites(body.data || []);
    }
  }

  toggleNotifications() {
    this.notificationsOpen.update((open) => !open);
  }

  async logout() {
    await this.clerk.signOut();
    this.router.navigate(['/login']);
  }
}
