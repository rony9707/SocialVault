import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class DeviceCompatibilityService {
  readonly message =
    'SocialVault is made for tablet and mobile devices only. Open this app on a tablet or phone.';

  readonly isSupported = signal(this.detectSupport());

  constructor() {
    window.addEventListener('resize', this.updateSupport);
  }

  private readonly updateSupport = () => {
    this.isSupported.set(this.detectSupport());
  };

  private detectSupport(): boolean {
    // return window.innerWidth <= 1024;
    return window.innerWidth <= 8000;  //For Running on Desktop for now, remove this line when ready to deploy to production
  }
}
