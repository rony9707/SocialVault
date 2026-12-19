import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-alert',
  standalone: true,
  templateUrl: './app-alert.html',
  styleUrl: './app-alert.css',
})
export class AppAlert {
  readonly message = input('');
  readonly kind = input<'error' | 'success' | 'info'>('info');
  readonly dismissed = output<void>();
}
