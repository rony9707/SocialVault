import { Component, effect, inject, input, output, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-settings-dialog',
  standalone: true,
  templateUrl: './settings-dialog.html',
  styleUrl: './settings-dialog.css',
})
export class SettingsDialog {
  readonly closed = output<void>();
  readonly mainChanged = output<string>();
  private readonly http = inject(HttpClient);
  readonly activeSection = signal('main');
  readonly groups = input<any[]>([]);
  readonly search = signal('');
  readonly error = signal('');
  readonly selectedId = signal('');

  constructor() {
    effect(() => {
      const groups = this.groups();
      if (!this.selectedId()) {
        const main = groups.find((group) => group.isMain);
        this.selectedId.set(main ? String(main._id) : '');
      }
    });
  }

  filteredGroups(): any[] {
    const query = this.search().trim().toLowerCase();
    if (!query) return this.groups();
    return this.groups().filter((group) =>
      String(group.name || '').toLowerCase().includes(query),
    );
  }

  async setMainGroup(): Promise<void> {
    const groupId = this.selectedId();
    if (!groupId) return;
    this.error.set('');
    try {
      await firstValueFrom(
        this.http.put<any>(`/api/group/main/${encodeURIComponent(groupId)}`, {}),
      );
      this.mainChanged.emit(groupId);
      this.closed.emit();
    } catch {
      this.error.set('Unable to update the main group.');
    }
  }
}
