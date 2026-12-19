import { Injectable, signal } from '@angular/core';

export type NotificationKind = 'success' | 'error' | 'info';

export interface AppNotification {
  id: number;
  kind: NotificationKind;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  readonly notifications = signal<AppNotification[]>([]);
  private nextId = 1;

  success(message: string) {
    this.show('success', message);
  }

  error(message: string) {
    this.show('error', message);
  }

  info(message: string) {
    this.show('info', message);
  }

  dismiss(id: number) {
    this.notifications.update((items) => items.filter((item) => item.id !== id));
  }

  private show(kind: NotificationKind, message: string) {
    const id = this.nextId++;
    this.notifications.update((items) => [...items, { id, kind, message }]);
    window.setTimeout(() => this.dismiss(id), kind === 'error' ? 6000 : 4000);
  }
}
