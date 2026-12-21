import { Component, output, signal } from '@angular/core';

@Component({
  selector: 'app-group-create-dialog',
  standalone: true,
  templateUrl: './group-create-dialog.html',
  styleUrl: './group-create-dialog.css',
})
export class GroupCreateDialog {
  readonly create = output<{ name: string; description: string; isMain: boolean }>();
  readonly cancelled = output<void>();
  readonly name = signal('');
  readonly description = signal('');
  readonly submitting = signal(false);
  readonly error = signal('');
  readonly isMain = signal(false);

  submit(event: SubmitEvent) {
    event.preventDefault();
    const groupName = this.name().trim();
    if (groupName.length < 2) {
      this.error.set('Enter at least 2 characters.');
      return;
    }
    if (!this.description().trim()) {
      this.error.set('Enter a description.');
      return;
    }
    this.error.set('');
    this.submitting.set(true);
    this.create.emit({
      name: groupName,
      description: this.description().trim(),
      isMain: this.isMain(),
    });
  }

  succeeded() {
    this.submitting.set(false);
  }

  failed(message: string) {
    this.submitting.set(false);
    this.error.set(message);
  }
}
