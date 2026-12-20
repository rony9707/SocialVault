import { inject } from '@angular/core';
import { ResolveFn, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ClerkService } from '../../shared/services/clerk.service';
import { NotificationService } from '../../shared/services/notification.service';
import { GroupService } from '../../shared/services/group.service';

export const groupResolver: ResolveFn<any | null> = (route) => {
  const clerk = inject(ClerkService);
  const router = inject(Router);
  const notifications = inject(NotificationService);
  const groupService = inject(GroupService);
  const id = route.paramMap.get('id');

  if (!id) {
    router.navigate(['/dashboard']);
    return null;
  }

  return (async () => {
    await clerk.initialize();
    if (!clerk.signedIn()) {
      await router.navigate(['/login']);
      return null;
    }

    try {
      return await firstValueFrom(
        groupService.getGroup(id),
      );
    } catch (error) {
      const httpError = error as HttpErrorResponse;
      notifications.error(
        httpError.status === 403
          ? 'You do not have access to this group.'
          : 'This group is unavailable.',
      );
      await router.navigate(['/dashboard']);
      return null;
    }
  })();
};
