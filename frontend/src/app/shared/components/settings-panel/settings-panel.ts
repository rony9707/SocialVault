import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-settings-panel',
  standalone: true,
  templateUrl: './settings-panel.html',
  styleUrl: './settings-panel.css',
})
export class SettingsPanel {
  private readonly http = inject(HttpClient);
  readonly activeSection = signal<'main-group'>('main-group');
  readonly groups = signal<any[]>([]);
  readonly search = signal('');
  readonly error = signal('');

  constructor() {
    void this.loadGroups();
  }

  async loadGroups(): Promise<void> {
    try {
      const response = await firstValueFrom(
        this.http.get<any>('/api/group/getgroups/me'),
      );
      this.groups.set(response.data || []);
    } catch {
      this.error.set('Unable to load groups.');
    }
  }

  filteredGroups(): any[] {
    const query = this.search().trim().toLowerCase();
    if (!query) return this.groups();
    return this.groups().filter((group) =>
      String(group.name || '').toLowerCase().includes(query),
    );
  }

  async setMainGroup(groupId: string): Promise<void> {
    this.error.set('');
    try {
      await firstValueFrom(
        this.http.put<any>(`/api/group/main/${encodeURIComponent(groupId)}`, {}),
      );
      this.groups.update((groups) =>
        groups.map((group) => ({
          ...group,
          isMain: String(group._id) === groupId,
        })),
      );
    } catch {
      this.error.set('Unable to update the main group.');
    }
  }
}
