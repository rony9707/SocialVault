import { Injectable, signal } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { ClerkService } from './clerk.service';

@Injectable({ providedIn: 'root' })
export class PresenceService {
  private socket?: Socket;
  readonly presence = signal<Record<string, boolean>>({});
  readonly groupInvite = signal<{ groupId: string; groupName: string } | null>(null);
  readonly pendingInvites = signal<any[]>([]);
  readonly groupRemoved = signal<{ groupId: string; groupName: string } | null>(null);

  async connect(clerk: ClerkService) {
    if (this.socket?.connected) return;
    const token = await clerk.token();
    const socketUrl = `${window.location.protocol}//${window.location.hostname}:4000`;
    this.socket = io(socketUrl, { auth: { token }, transports: ['websocket', 'polling'] });
    this.socket.on('user_presence', (event: { clerkId: string; isOnline: boolean }) => {
      this.presence.update((presence) => ({ ...presence, [event.clerkId]: event.isOnline }));
    });
    this.socket.on('group_invite', (event: { groupId: string; groupName: string }) => {
      this.groupInvite.set(event);
      this.pendingInvites.update((invites) => {
        if (invites.some((invite) => String(invite.groupId) === event.groupId)) return invites;
        return [{ ...event, status: 'pending' }, ...invites];
      });
    });
    this.socket.on('group_removed', (event: { groupId: string; groupName: string }) => {
      this.groupRemoved.set(event);
    });
  }

  setPendingInvites(invites: any[]) {
    this.pendingInvites.set(invites.filter((invite) => invite.status === 'pending'));
  }

  clearRemovedGroup() {
    this.groupRemoved.set(null);
  }

  disconnect() {
    this.socket?.disconnect();
    this.socket = undefined;
  }
}
