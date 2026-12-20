import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-group-list',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './group-list.html',
  styleUrl: './group-list.css',
})
export class GroupList {
  readonly groups = input<any[]>([]);
  readonly visibleGroups = input<any[]>([]);
  readonly create = output<void>();
  readonly delete = output<string>();


  invitationCount(group: any, status: string) {
    return (group.invitations || []).filter(
      (invitation: any) => invitation.status === status,
    ).length;
  }
}
