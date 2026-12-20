import { Component, HostListener, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ClerkService } from '../../../services/clerk.service';
import { Router } from '@angular/router';
import { NotificationService } from '../../../services/notification.service';

@Component({
  selector: 'app-mobile-header-actions',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './mobile-header-actions.html',
  styleUrl: './mobile-header-actions.css',
})
export class MobileHeaderActions {
  readonly clerk = inject(ClerkService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  readonly open = signal(false);
  readonly closing = signal(false);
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
