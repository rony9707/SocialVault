import { Component, ComponentRef, OnInit, ViewChild, ViewContainerRef, effect, inject, signal } from '@angular/core';
import { ClerkService } from '../../shared/services/clerk.service';
import { Router } from '@angular/router';
import { PresenceService } from '../../shared/services/presence.service';
import { GroupCreateDialog } from '../../shared/components/group-create-dialog/group-create-dialog';
import { GroupList } from '../../shared/components/group-list/group-list';
import { AppAlert } from '../../shared/components/app-alert/app-alert';
import { DeleteConfirmDialog } from '../../shared/components/delete-confirm-dialog/delete-confirm-dialog';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-dashboard',
  imports: [GroupList, AppAlert],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class DashboardComponent implements OnInit {
  private readonly clerk = inject(ClerkService);
  private readonly presence = inject(PresenceService);
  constructor() {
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
    this.dialogRef.instance.create.subscribe(({ name, description }) =>
      void this.createGroup(name, description),
    );
  }

  closeCreateDialog() {
    this.dialogRef?.destroy();
    this.dialogRef = undefined;
  }

  async createGroup(name: string, description: string) {
    if (name.length < 2) return;
    this.creating.set(true);
    this.error.set('');
    try {
      const body = await firstValueFrom(
        this.http.post<any>('/api/group/creategroup', { name, description }),
      );
      const createdGroup = body.group || body.data;
      if (createdGroup) this.groups.update((groups) => [createdGroup, ...groups]);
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
    if (!this.dialogHost) return;
    if (this.dialogRef) this.closeCreateDialog();
    const group = this.groups().find((item) => item._id === groupId);
    const confirmRef = this.dialogHost.createComponent(DeleteConfirmDialog);
    confirmRef.instance.groupName = group?.name || '';
    confirmRef.instance.cancelled.subscribe(() => confirmRef.destroy());
    confirmRef.instance.confirmed.subscribe(() => {
      confirmRef.destroy();
      void this.performDeleteGroup(groupId);
    });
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
      const httpError = error as HttpErrorResponse;
      this.error.set(httpError.error?.error || 'Unable to delete group');
      return;
    }
  }
}
