import { Component, ElementRef, AfterViewInit, ViewChild, inject } from '@angular/core';
import { ClerkService } from '../../shared/services/clerk.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent implements AfterViewInit {
  @ViewChild('signIn') signIn!: ElementRef<HTMLDivElement>;

  private readonly clerk = inject(ClerkService);

  async ngAfterViewInit() {
    await this.clerk.initialize();

    this.clerk.clerk?.mountSignIn(this.signIn.nativeElement);
  }
}
