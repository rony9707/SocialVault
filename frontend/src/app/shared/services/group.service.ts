import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

export type GroupAccessAction =
  | 'add'
  | 'remove'
  | 'makeadmin'
  | 'removeadmin';

@Injectable({ providedIn: 'root' })
export class GroupService {
  private readonly http = inject(HttpClient);

  getGroup(id: string, token: string) {
    return this.http.get<any>(`/api/group/${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  modifyAccess(
    groupId: string,
    email: string,
    action: GroupAccessAction,
    token: string,
  ) {
    return this.http.put<any>(
      `/api/group/manageGroupAccess/${encodeURIComponent(groupId)}/${encodeURIComponent(email)}/${action}`,
      {},
      { headers: { Authorization: `Bearer ${token}` } },
    );
  }
}
