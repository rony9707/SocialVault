import { Injectable, signal } from '@angular/core';
import { Clerk } from '@clerk/clerk-js';

@Injectable({ providedIn: 'root' })
export class ClerkService {
  readonly ready = signal(false);
  readonly signedIn = signal(false);
  clerk?: Clerk;
  private initialization?: Promise<void>;
  private backendAuthentication?: Promise<unknown>;

  async initialize() {
    if (this.ready()) return;
    if (this.initialization) return this.initialization;

    this.initialization = (async () => {
      const response = await fetch('/api/auth/config');
      const config = await response.json();
      if (!config.publishableKey) throw new Error('Clerk is not configured');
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

  async authenticateBackend() {
    if (this.backendAuthentication) return this.backendAuthentication;

    const token = await this.token();
    if (!token) throw new Error('Not authenticated');

    this.backendAuthentication = (async () => {
      const response = await fetch('/api/auth/login', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || 'Backend authentication failed');
      }
      return result;
    })();

    try {
      return await this.backendAuthentication;
    } catch (error) {
      this.backendAuthentication = undefined;
      throw error;
    }
  }

  async getProfile() {
    const token = await this.token();
    if (!token) throw new Error('Not authenticated');

    const response = await fetch('/api/auth/profile', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.message || 'Unable to load profile');
    }
    return result.data;
  }

  async token() {
    return (await this.clerk?.session?.getToken()) || '';
  }

  async signOut() {
    const token = await this.token();
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch (error) {
        console.error('Backend logout failed:', error);
      }
    }

    await this.clerk?.signOut();
    this.signedIn.set(false);
    this.backendAuthentication = undefined;
  }
}
