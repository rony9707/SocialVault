import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './shared/components/header/header';
import { DeviceCompatibilityService } from './shared/services/device-compatibility.service';
import { NotificationContainer } from './shared/components/notifications/notification-container';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, NotificationContainer],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly device = inject(DeviceCompatibilityService);
}
