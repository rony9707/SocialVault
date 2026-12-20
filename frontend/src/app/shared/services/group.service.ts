import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, finalize, of, shareReplay, tap } from 'rxjs';

export type GroupAccessAction =
  | 'add'
  | 'remove'
  | 'makeadmin'
  | 'removeadmin';

@Injectable({ providedIn: 'root' })
export class GroupService {
  private readonly http = inject(HttpClient);
  private readonly groupCache = new Map<
    string,
    { data: any; expiresAt: number }
  >();
  private readonly pendingGroups = new Map<string, Observable<any>>();

  invalidateGroup(id: string) {
    this.groupCache.delete(id);
  }

  getGroup(id: string) {
    const cached = this.groupCache.get(id);
    if (cached && cached.expiresAt > Date.now()) {
      return of(cached.data);
    }

    const pending = this.pendingGroups.get(id);
    if (pending) return pending;

    const request = this.http
      .get<any>(`/api/group/${encodeURIComponent(id)}`)
      .pipe(
        tap((data) =>
          this.groupCache.set(id, {
            data,
            expiresAt: Date.now() + 1000,
          }),
        ),
        finalize(() => this.pendingGroups.delete(id)),
        shareReplay({ bufferSize: 1, refCount: true }),
      );
    this.pendingGroups.set(id, request);
    return request;
  }

  modifyAccess(
    groupId: string,
    email: string,
    action: GroupAccessAction,
  ) {
    return this.http.put<any>(
      `/api/group/manageGroupAccess/${encodeURIComponent(groupId)}/${encodeURIComponent(email)}/${action}`,
      {},
    );
  }
}
