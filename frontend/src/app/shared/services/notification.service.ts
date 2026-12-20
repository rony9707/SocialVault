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
  readonly confirmation = signal<{
    id: number;
    message: string;
  } | null>(null);
  private nextId = 1;
  private confirmationResolve?: (confirmed: boolean) => void;

  success(message: string) {
    this.show('success', message);
  }

  error(message: string) {
    this.show('error', message);
  }

  info(message: string) {
    this.show('info', message);
  }

  confirm(message: string): Promise<boolean> {
    return new Promise((resolve) => {
      this.confirmationResolve = resolve;
      this.confirmation.set({ id: this.nextId++, message });
    });
  }

  respondToConfirmation(confirmed: boolean) {
    this.confirmation.set(null);
    this.confirmationResolve?.(confirmed);
    this.confirmationResolve = undefined;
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
