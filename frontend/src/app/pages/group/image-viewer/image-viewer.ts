import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-image-viewer',
  standalone: true,
  templateUrl: './image-viewer.html',
  styleUrl: './image-viewer.css',
})
export class ImageViewer {
  readonly images = input<any[]>([]);
  readonly index = input<number>(0);
  readonly closed = output<void>();
  readonly moved = output<-1 | 1>();

  currentImage() {
    return this.images()[this.index()] || null;
  }
}
