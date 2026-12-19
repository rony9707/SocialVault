import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PresenceService } from '../../../services/presence.service';

@Component({
  selector: 'app-group-notifications',
  imports: [RouterLink],
  templateUrl: './group-notifications.html',
  styleUrl: './group-notifications.css',
})
export class GroupNotifications {
  readonly presence = inject(PresenceService);
  readonly open = signal(false);

  toggle() {
    this.open.update((value) => !value);
  }

  close() {
    this.open.set(false);
  }
}
