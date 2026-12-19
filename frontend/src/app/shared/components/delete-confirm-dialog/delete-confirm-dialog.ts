import { Component, output } from '@angular/core';

@Component({
  selector: 'app-delete-confirm-dialog',
  standalone: true,
  templateUrl: './delete-confirm-dialog.html',
  styleUrl: './delete-confirm-dialog.css',
})
export class DeleteConfirmDialog {
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
  groupName = '';
}
