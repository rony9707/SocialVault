import { Component, HostListener, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ClerkService } from '../../../services/clerk.service';
import { Router } from '@angular/router';
import { NotificationService } from '../../../services/notification.service';
import { SettingsDialog } from '../../settings-dialog/settings-dialog';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-mobile-header-actions',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, SettingsDialog],
  templateUrl: './mobile-header-actions.html',
  styleUrl: './mobile-header-actions.css',
})
export class MobileHeaderActions {
  readonly clerk = inject(ClerkService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  readonly open = signal(false);
  readonly closing = signal(false);
  readonly settingsOpen = signal(false);
  readonly settingsGroups = signal<any[]>([]);
  private readonly http = inject(HttpClient);
  private closeTimer?: ReturnType<typeof setTimeout>;

  toggle() {
    if (this.open()) {
      this.close();
      return;
    }
    this.open.set(true);
  }

  close() {
    if (!this.open() || this.closing()) return;
    this.closing.set(true);
    clearTimeout(this.closeTimer);
    this.closeTimer = setTimeout(() => {
      this.open.set(false);
      this.closing.set(false);
    }, 180);
  }

  async toggleSettings(): Promise<void> {
    try {
      const response = await firstValueFrom(
        this.http.get<any>('/api/group/getgroups/me'),
      );
      this.settingsGroups.set(response.data || []);
      this.settingsOpen.set(true);
    } catch {
      this.notifications.error('Unable to load groups.');
    }
  }

  onMainChanged(groupId: string): void {
    this.settingsGroups.update((groups) =>
      groups.map((group) => ({
        ...group,
        isMain: String(group._id) === groupId,
      })),
    );
    window.dispatchEvent(new CustomEvent('main-group-changed', { detail: groupId }));
  }

  @HostListener('document:keydown.escape')
  closeOnEscape() {
    this.close();
  }

  @HostListener('document:pointerdown', ['$event'])
  closeOnOutsideClick(event: PointerEvent) {
    const target = event.target as HTMLElement;
    if (!target.closest('app-mobile-header-actions')) this.close();
  }

  async logout() {
    if (!await this.notifications.confirm('Are you sure you want to log out?')) return;
    await this.clerk.signOut();
    await this.router.navigate(['/login']);
  }
}
