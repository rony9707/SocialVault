import { Component, inject } from '@angular/core';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-notifications',
  templateUrl: './notification-container.html',
  styleUrl: './notification-container.css',
})
export class NotificationContainer {
  readonly notifications = inject(NotificationService);
}
