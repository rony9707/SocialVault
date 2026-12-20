import { Component, effect, signal } from '@angular/core';
import { inject } from '@angular/core';
import { ClerkService } from '../../services/clerk.service';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { PresenceService } from '../../services/presence.service';
import { NotificationService } from '../../services/notification.service';
import { GroupNotifications } from './group-notifications/group-notifications';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs/internal/firstValueFrom';
import { MobileHeaderActions } from './mobile-header-actions/mobile-header-actions';

@Component({
  imports: [RouterLink, RouterLinkActive, GroupNotifications, MobileHeaderActions],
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

  private readonly http = inject(HttpClient);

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

  async setupNotifications(): Promise<void> {
    if (this.notificationSetupStarted) return;

    this.notificationSetupStarted = true;

    try {
      await this.presence.connect(this.clerk);

      const response = await firstValueFrom(
        this.http.get<any>('/api/group/userNotifications'),
      );

      this.presence.setPendingInvites(response.data || []);
    } catch (error) {
      this.notificationSetupStarted = false;
      console.error('Notification setup failed:', error);
    }
  }

  toggleNotifications() {
    this.notificationsOpen.update((open) => !open);
  }

  async logout() {
    if (!await this.notifications.confirm('Are you sure you want to log out?')) return;
    await this.clerk.signOut();
    this.router.navigate(['/login']);
  }
}
