import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { ClerkService } from '../../shared/services/clerk.service';
import { ProfileLoader } from '../../shared/components/profile-loader/profile-loader';
import { PresenceService } from '../../shared/services/presence.service';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs/internal/firstValueFrom';

@Component({
  selector: 'app-profile',
  imports: [ProfileLoader],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class ProfileComponent implements OnInit {
  private readonly clerk = inject(ClerkService);
  private readonly presence = inject(PresenceService);
  readonly user = signal<any>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly invites = signal<any[]>([]);
  readonly pendingInvites = computed(() =>
    this.invites().filter((invite) => invite.status === 'pending'),
  );

  private readonly http = inject(HttpClient);

  constructor() {
    effect(() => {
      if (this.presence.groupInvite()) void this.loadInvites();
    });
  }

  async ngOnInit() {
    await this.loadProfile();
    await this.presence.connect(this.clerk);
    await this.loadInvites();
  }

  async loadInvites(): Promise<void> {
    try {
      const response = await firstValueFrom(
        this.http.get<any>('/api/group/userNotifications'),
      );

      const invites = response.data || [];

      this.invites.set(invites);
      this.presence.setPendingInvites(invites);
    } catch (error: any) {
      console.error(error.error?.message || 'Unable to load invitations', error);
    }
  }

  async respondInvite(groupId: string, action: 'accept' | 'reject'): Promise<void> {
    try {
      await firstValueFrom(
        this.http.post(
          `/api/group/respondToInvite/${encodeURIComponent(groupId)}/${action}`,
          {},
        ),
      );

      await this.loadInvites();
    } catch (error: any) {
      throw new Error(error.error?.message || 'Unable to respond to invitation');
    }
  }

  async loadProfile() {
    this.loading.set(true);
    this.error.set('');
    try {
      await this.clerk.initialize();
      this.user.set(await this.clerk.getProfile());
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Unable to load profile');
    } finally {
      this.loading.set(false);
    }
  }

  retry() {
    void this.loadProfile();
  }

  initials(profile: any): string {
    const name = profile.fullName || 'U';
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part: string) => part.charAt(0))
      .join('')
      .toUpperCase();
  }

  createdAt(profile: any): string {
    const value = profile.createdAt;
    if (!value) return 'Not available';
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? 'Not available'
      : new Intl.DateTimeFormat(undefined, {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }).format(date);
  }

  lastLogin(profile: any): string {
    const value = profile.lastLogin;
    if (!value) return 'Not available';
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? 'Not available'
      : new Intl.DateTimeFormat(undefined, {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        }).format(date);
  }
}
