import { Component, ComponentRef, OnDestroy, OnInit, ViewChild, ViewContainerRef, effect, inject, signal } from '@angular/core';
import { ClerkService } from '../../shared/services/clerk.service';
import { Router } from '@angular/router';
import { PresenceService } from '../../shared/services/presence.service';
import { GroupCreateDialog } from '../../shared/components/group-create-dialog/group-create-dialog';
import { GroupList } from '../../shared/components/group-list/group-list';
import { AppAlert } from '../../shared/components/app-alert/app-alert';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { NotificationService } from '../../shared/services/notification.service';

@Component({
  selector: 'app-dashboard',
  imports: [GroupList, AppAlert],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class DashboardComponent implements OnInit, OnDestroy {
  private readonly clerk = inject(ClerkService);
  private readonly presence = inject(PresenceService);
  private readonly notifications = inject(NotificationService);
  constructor() {
    window.addEventListener('main-group-changed', this.handleMainGroupChanged);
    effect(() => {
      const removed = this.presence.groupRemoved();
      if (!removed) return;
      this.groups.update((groups) =>
        groups.filter((group) => String(group._id) !== String(removed.groupId)),
      );
      this.presence.clearRemovedGroup();
    });
    effect(() => {
      if (this.presence.inviteStatus()) void this.loadGroups();
    });
  }

  readonly groups = signal<any[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly creating = signal(false);
  readonly searchQuery = signal('');
  @ViewChild('dialogHost', { read: ViewContainerRef }) dialogHost?: ViewContainerRef;
  private dialogRef?: ComponentRef<GroupCreateDialog>;

  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);

  private readonly handleMainGroupChanged = (event: Event) => {
    const groupId = (event as CustomEvent<string>).detail;
    this.groups.update((groups) =>
      groups.map((group) => ({
        ...group,
        isMain: String(group._id) === groupId,
      })),
    );
  };

  ngOnDestroy(): void {
    window.removeEventListener('main-group-changed', this.handleMainGroupChanged);
  }

  async ngOnInit() {
    try {
      await this.clerk.initialize();
      if (!this.clerk.signedIn()) {
        this.router.navigate(['/login']);
        return;
      }
      await this.clerk.authenticateBackend();
      await this.presence.connect(this.clerk);
      await this.loadGroups();
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Unable to load dashboard');
      this.loading.set(false);
    }
  }

  async loadGroups() {
    const body = await firstValueFrom(this.http.get<any>('/api/group/getgroups/me'));
    this.groups.set(body.data || []);
    this.loading.set(false);
  }

  openCreateDialog() {
    if (!this.dialogHost || this.dialogRef) return;
    this.dialogRef = this.dialogHost.createComponent(GroupCreateDialog);
    this.dialogRef.instance.cancelled.subscribe(() => this.closeCreateDialog());
    this.dialogRef.instance.create.subscribe(({ name, description, isMain }) =>
      void this.createGroup(name, description, isMain),
    );
  }

  closeCreateDialog() {
    this.dialogRef?.destroy();
    this.dialogRef = undefined;
  }

  async createGroup(name: string, description: string, isMain: boolean) {
    if (name.length < 2) return;
    this.creating.set(true);
    this.error.set('');
    try {
      const body = await firstValueFrom(
        this.http.post<any>('/api/group/creategroup', { name, description, isMain }),
      );
      const createdGroup = body.group || body.data;
      if (createdGroup) {
        this.groups.update((groups) => [
          { ...createdGroup, isMain: isMain },
          ...groups.map((group) => isMain ? { ...group, isMain: false } : group),
        ]);
      }
      this.searchQuery.set('');
      this.dialogRef?.instance.succeeded();
      this.closeCreateDialog();
    } catch (error) {
      const httpError = error as HttpErrorResponse;
      const message =
        httpError.error?.error || httpError.error?.message || 'Unable to create group';
      this.error.set(message);
      this.dialogRef?.instance.failed(message);
    }
    this.creating.set(false);
  }

  filteredGroups() {
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) return this.groups();
    return this.groups().filter((group) =>
      String(group.name || '').toLowerCase().includes(query),
    );
  }

  async deleteGroup(groupId: string) {
    const group = this.groups().find((item) => item._id === groupId);
    const confirmed = await this.notifications.confirm(
      `Delete ${group?.name || 'this group'}? This cannot be undone.`,
    );
    if (confirmed) await this.performDeleteGroup(groupId);
  }

  async performDeleteGroup(groupId: string) {
    try {
      await firstValueFrom(
        this.http.delete(
          `/api/group/deletegroup/${encodeURIComponent(groupId)}`,
        ),
      );
      this.groups.update((groups) => groups.filter((group) => group._id !== groupId));
    } catch (error) {
      console.log('Error deleting group:', error);
      const httpError = error as HttpErrorResponse;
      this.error.set(httpError.error?.message || 'Unable to delete group');
      return;
    }
  }
}
