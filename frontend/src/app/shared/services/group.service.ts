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

  getGroup(id: string) {
    return this.http.get<any>(`/api/group/${encodeURIComponent(id)}`);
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
