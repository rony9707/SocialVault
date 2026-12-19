import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { ClerkService } from '../../shared/services/clerk.service';
import { ProfileLoader } from '../../shared/components/profile-loader/profile-loader';
import { PresenceService } from '../../shared/services/presence.service';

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

  async loadInvites() {
    const token = await this.clerk.token();
    const response = await fetch('/api/group/userNotifications', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return;
    const body = await response.json();
    this.invites.set(body.data || []);
    this.presence.setPendingInvites(body.data || []);
  }

  async respondInvite(groupId: string, action: 'accept' | 'reject') {
    const token = await this.clerk.token();
    const response = await fetch(
      `/api/group/respondToInvite/${encodeURIComponent(groupId)}/${action}`,
      { method: 'POST', headers: { Authorization: `Bearer ${token}` } },
    );
    if (response.ok) await this.loadInvites();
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
      : new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'long', day: 'numeric' }).format(date);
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
