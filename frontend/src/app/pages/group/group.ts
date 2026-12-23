import { Component, OnInit, ViewChild, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ClerkService } from '../../shared/services/clerk.service';
import { GroupAccess } from './group-access/group-access';
import { NotificationService } from '../../shared/services/notification.service';
import { GroupAccessAction, GroupService } from '../../shared/services/group.service';
import { firstValueFrom } from 'rxjs';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { PresenceService } from '../../shared/services/presence.service';
import { ImageViewer } from './image-viewer/image-viewer';
import { ImageCacheService } from '../../shared/services/image-cache.service';

@Component({
  selector: 'app-group',
  imports: [GroupAccess, ImageViewer],
  templateUrl: './group.html',
  styleUrl: './group.css',
})
export class GroupComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly clerk = inject(ClerkService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  private readonly groupService = inject(GroupService);
  private readonly presence = inject(PresenceService);
  private readonly http = inject(HttpClient);
  private readonly imageCache = inject(ImageCacheService);
  @ViewChild('groupAccess') groupAccess?: GroupAccess;
  readonly group = signal<any>(null);
  readonly isAdmin = signal(false);
  readonly isCreator = signal(false);
  readonly admins = signal<any[]>([]);
  readonly error = signal('');
  readonly inviteEmail = signal('');
  readonly updating = signal(false);
  readonly ownEmail = signal('');
  readonly invitations = signal<any[]>([]);
  readonly images = signal<any[]>([]);
  readonly uploading = signal(false);
  readonly imagePage = signal(1);
  readonly imagePages = signal(1);
  readonly viewerIndex = signal<number | null>(null);
  readonly imagePageSize = 20;
  readonly selectedImageIds = signal<string[]>([]);
  readonly selectionMenuOpen = signal(false);
  readonly imagesLoading = signal(false);
  constructor() {
    effect(() => {
      const status = this.presence.inviteStatus();
      const groupId = this.route.snapshot.paramMap.get('id');
      if (status && String(status.groupId) === String(groupId)) {
        void this.loadGroup();
      }
    });
  }

  async runMemberAction(email: string, action: Exclude<GroupAccessAction, 'add'>) {
    await this.modifyAccess(email, action);
  }

  async invitePeople(emails: string[]) {
    if (!emails.length) return;
    const confirmed = await this.notifications.confirm(
      `Invite ${emails.length} person${emails.length === 1 ? '' : 's'} to this group?`,
    );
    if (!confirmed) return;

    this.updating.set(true);
    const successful: string[] = [];
    const failed: string[] = [];
    for (const email of emails) {
      try {
        await firstValueFrom(
          this.groupService.modifyAccess(this.group()?._id, email, 'add'),
        );
        successful.push(email);
      } catch {
        failed.push(email);
      }
    }
    this.updating.set(false);
    if (successful.length) {
      this.groupAccess?.removeInvites(successful);
      await this.loadGroup();
      this.notifications.success(
        `${successful.length} invitation${successful.length === 1 ? '' : 's'} sent successfully`,
      );
    }
    if (failed.length) {
      this.notifications.error(`Failed to invite ${failed.join(', ')}`);
    }
  }

  async ngOnInit() {
    await this.clerk.initialize();
    this.ownEmail.set(
      this.clerk.clerk?.user?.primaryEmailAddress?.emailAddress ||
        this.clerk.clerk?.user?.emailAddresses?.[0]?.emailAddress ||
        '',
    );
    const body = this.route.snapshot.data['group'];
    if (!body) return;
    this.group.set(body.data);
    this.isAdmin.set(body.isAdmin);
    this.isCreator.set(body.isCreator);
    this.admins.set(body.admins || []);
    this.invitations.set(body.invitations || []);
    await this.loadImages();
  }

  async loadImages(page = this.imagePage()) {
    const groupId = this.route.snapshot.paramMap.get('id');
    if (!groupId) return;
    this.imagesLoading.set(true);
    try {
      const response = await firstValueFrom(
        this.imageCache.getPage(groupId, page, this.imagePageSize),
      );
      this.imagePage.set(response.meta?.page || page);
      this.imagePages.set(response.meta?.pages || 1);
      this.images.set(response.data || []);
    } catch (error) {
      console.error('Unable to load images', error);
    } finally {
      this.imagesLoading.set(false);
    }
  }

  openImage(index: number) {
    this.viewerIndex.set(index);
  }

  toggleImageSelection(id: string) {
    this.selectedImageIds.update((selected) =>
      selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id],
    );
  }

  isImageSelected(id: string) {
    return this.selectedImageIds().includes(id);
  }

  async deleteSelectedImages() {
    const ids = this.selectedImageIds();
    if (!ids.length || !this.isAdmin()) return;
    if (!await this.notifications.confirm(`Delete ${ids.length} selected image${ids.length === 1 ? '' : 's'}?`)) return;
    try {
      await firstValueFrom(
        this.http.delete('/api/upload/selected', { body: { ids } }),
      );
      this.imageCache.invalidateGroup(this.route.snapshot.paramMap.get('id') || '');
      this.selectedImageIds.set([]);
      this.selectionMenuOpen.set(false);
      await this.loadImages(this.imagePage());
    } catch (error) {
      const httpError = error as HttpErrorResponse;
      this.notifications.error(httpError.error?.message || 'Unable to delete images');
    }
  }

  async downloadSelectedImages() {
    const ids = this.selectedImageIds();
    if (!ids.length) return;
    try {
      const blob = await firstValueFrom(
        this.http.post('/api/upload/download-selected', { ids }, { responseType: 'blob' }),
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'selected-images.zip';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      this.selectionMenuOpen.set(false);
    } catch (error) {
      this.notifications.error('Unable to download selected images');
    }
  }

  viewerIndexValue() {
    return this.viewerIndex() ?? 0;
  }

  closeViewer() {
    this.viewerIndex.set(null);
  }

  moveViewer(direction: -1 | 1) {
    const current = this.viewerIndex();
    if (current === null) return;
    const next = (current + direction + this.images().length) % this.images().length;
    this.viewerIndex.set(next);
  }

  async downloadAll() {
    const groupId = this.route.snapshot.paramMap.get('id');
    if (!groupId) return;
    try {
      const blob = await firstValueFrom(
        this.http.get(`/api/upload/download-all/${encodeURIComponent(groupId)}`, {
          responseType: 'blob',
        }),
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `group-${groupId}-images.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      this.notifications.error('Unable to download images');
    }
  }

  async uploadImage(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    const groupId = this.route.snapshot.paramMap.get('id');
    if (!file || !groupId) {
      input.value = '';
      return;
    }

    const formData = new FormData();
    formData.append('image', file);
    formData.append('groupId', groupId);
    this.uploading.set(true);
    try {
      await firstValueFrom(this.http.post('/api/upload/uploadImage', formData));
      this.imageCache.invalidateGroup(groupId);
      await this.loadImages();
    } catch (error) {
      const httpError = error as HttpErrorResponse;
      this.notifications.error(httpError.error?.message || 'Unable to upload image');
    } finally {
      this.uploading.set(false);
      input.value = '';
    }
  }

  async downloadOriginal(image: any) {
    try {
      const blob = await firstValueFrom(
        this.http.get(`/api/upload/download/${encodeURIComponent(image._id)}`, {
          responseType: 'blob',
        }),
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = image.name || 'image';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      this.notifications.error('Unable to download original image');
    }
  }

  async deleteImage(image: any) {
    if (!this.isAdmin()) return;
    try {
      await firstValueFrom(
        this.http.delete(`/api/upload/${encodeURIComponent(image._id)}`),
      );
      this.imageCache.invalidateGroup(this.route.snapshot.paramMap.get('id') || '');
      await this.loadImages(this.imagePage());
    } catch (error) {
      const httpError = error as HttpErrorResponse;
      this.notifications.error(httpError.error?.message || 'Unable to delete image');
    }
  }

  async modifyAccess(email: string, action: GroupAccessAction) {
    const targetEmail = email.trim();
    if (!targetEmail) return;
    if (action === 'remove') {
      const leavingOwnGroup = targetEmail.toLowerCase() === this.ownEmail().toLowerCase();
      const message = leavingOwnGroup
        ? 'Are you sure you want to leave this group?'
        : `Are you sure you want to remove ${targetEmail} from the group?`;
      if (!await this.notifications.confirm(message)) return;
    }
    if (action === 'makeadmin') {
      if (!await this.notifications.confirm(`Make ${targetEmail} an admin?`)) return;
    }
    if (action === 'removeadmin') {
      if (!await this.notifications.confirm(`Remove admin access from ${targetEmail}?`)) return;
    }
    if (action === 'add') {
      if (!await this.notifications.confirm(`Invite ${targetEmail} to this group?`)) return;
    }
    this.error.set('');
    try {
      this.updating.set(true);
      await firstValueFrom(
        this.groupService.modifyAccess(this.group()?._id, targetEmail, action),
      );
      await this.loadGroup();
      this.inviteEmail.set('');
      const messages: Record<string, string> = {
        add: `Invitation sent to ${email}`,
        remove:
          email === this.ownEmail()
            ? `You left ${this.group()?.name || 'the group'}`
            : `${email} was removed from the group`,
        makeadmin: `${email} is now an admin`,
        removeadmin: `${email} is no longer an admin`,
      };
      this.notifications.success(messages[action]);
      if (action === 'remove' && email === this.ownEmail()) {
        await this.router.navigate(['/dashboard']);
      }
      this.updating.set(false);
    } catch (error) {
      this.updating.set(false);
      const httpError = error as HttpErrorResponse;
      const message =
        httpError.error?.message || httpError.error?.error || 'Unable to update access';
      this.error.set(message);
      this.notifications.error(message);
    }
  }

  async loadGroup() {
    const id = this.route.snapshot.paramMap.get('id') || '';
    try {
      this.groupService.invalidateGroup(id);
      const body = await firstValueFrom(this.groupService.getGroup(id));
      this.group.set(body.data);
      this.isAdmin.set(body.isAdmin);
      this.isCreator.set(body.isCreator);
      this.admins.set(body.admins || []);
      this.invitations.set(body.invitations || []);
    } catch (error) {
      const httpError = error as HttpErrorResponse;
      this.notifications.error(
        httpError.error?.message || httpError.error?.error || 'Unable to refresh group',
      );
    }
  }

  leaveGroup() {
    if (!this.ownEmail()) return;
    void this.modifyAccess(this.ownEmail(), 'remove');
  }
}
