import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Clerk } from '@clerk/clerk-js';
import { firstValueFrom } from 'rxjs/internal/firstValueFrom';

@Injectable({ providedIn: 'root' })
export class ClerkService {
  readonly ready = signal(false);
  readonly signedIn = signal(false);
  clerk?: Clerk;
  private initialization?: Promise<void>;
  private backendAuthentication?: Promise<unknown>;

  private http = inject(HttpClient);

  // Initialize Clerk
  async initialize(): Promise<void> {
    if (this.ready()) return;
    if (this.initialization) return this.initialization;

    this.initialization = (async () => {
      const config = await firstValueFrom(this.http.get<any>('/api/auth/config'));

      if (!config.publishableKey) {
        throw new Error('Clerk is not configured');
      }

      this.clerk = new Clerk(config.publishableKey);

      await this.clerk.load();

      this.signedIn.set(Boolean(this.clerk.session));
      this.ready.set(true);
    })();

    try {
      await this.initialization;
    } catch (error) {
      this.initialization = undefined;
      throw error;
    }
  }

  // Authenticate with backend
  async authenticateBackend(): Promise<any> {
    if (this.backendAuthentication) {
      return this.backendAuthentication;
    }

    const token = await this.token();

    if (!token) {
      throw new Error('Not authenticated');
    }

    this.backendAuthentication = (async () => {
      try {
        return await firstValueFrom(this.http.get<any>('/api/auth/login'));
      } catch (error: any) {
        throw new Error(error.error?.message || 'Backend authentication failed');
      }
    })();

    try {
      return await this.backendAuthentication;
    } catch (error) {
      this.backendAuthentication = undefined;
      throw error;
    }
  }

  // Get user profile
  async getProfile(): Promise<any> {
    const token = await this.token();

    if (!token) {
      throw new Error('Not authenticated');
    }

    try {
      const result = await firstValueFrom(this.http.get<any>('/api/auth/profile'));

      return result.data;
    } catch (error: any) {
      throw new Error(error.error?.message || 'Unable to load profile');
    }
  }

  // Get Clerk session token
  async token(): Promise<string> {
    return (await this.clerk?.session?.getToken()) || '';
  }

  // Sign out
  async signOut(): Promise<void> {
    const token = await this.token();

    if (token) {
      try {
        await firstValueFrom(this.http.post('/api/auth/logout', {}));
      } catch (error) {
        console.error('Backend logout failed:', error);
      }
    }

    await this.clerk?.signOut();

    this.signedIn.set(false);
    this.backendAuthentication = undefined;
  }
}
