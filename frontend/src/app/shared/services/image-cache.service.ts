import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, finalize, shareReplay, tap } from 'rxjs';

export interface CachedImagePage {
  data: any[];
  meta: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

@Injectable({ providedIn: 'root' })
export class ImageCacheService {
  private readonly http = inject(HttpClient);
  private readonly cache = new Map<string, { response: CachedImagePage; expiresAt: number }>();
  private readonly pending = new Map<string, Observable<CachedImagePage>>();
  private readonly generations = new Map<string, number>();
  private readonly ttlMs = 5 * 60 * 1000;

  getPage(groupId: string, page: number, limit: number) {
    const key = this.key(groupId, page, limit);
    const generation = this.generations.get(groupId) || 0;
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return new Observable<CachedImagePage>((subscriber) => {
        subscriber.next(cached.response);
        subscriber.complete();
      });
    }

    const request = this.pending.get(key);
    if (request) return request;

    const response = this.http
      .get<CachedImagePage>(
        `/api/upload/group/${encodeURIComponent(groupId)}?page=${page}&limit=${limit}`,
      )
      .pipe(
        tap((body) => {
          if ((this.generations.get(groupId) || 0) === generation) {
            this.cache.set(key, {
              response: body,
              expiresAt: Date.now() + this.ttlMs,
            });
          }
        }),
        finalize(() => this.pending.delete(key)),
        shareReplay({ bufferSize: 1, refCount: true }),
      );
    this.pending.set(key, response);
    return response;
  }

  invalidateGroup(groupId: string) {
    const prefix = `${groupId}:`;
    this.generations.set(groupId, (this.generations.get(groupId) || 0) + 1);
    for (const key of this.cache.keys()) {
      if (key.startsWith(prefix)) this.cache.delete(key);
    }
    for (const key of this.pending.keys()) {
      if (key.startsWith(prefix)) this.pending.delete(key);
    }
  }

  private key(groupId: string, page: number, limit: number) {
    return `${groupId}:${page}:${limit}`;
  }
}
