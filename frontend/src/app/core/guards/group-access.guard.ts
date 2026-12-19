import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ClerkService } from '../../shared/services/clerk.service';
import { NotificationService } from '../../shared/services/notification.service';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export const groupAccessGuard: CanActivateFn = async (route) => {
  const clerk = inject(ClerkService);
  const router = inject(Router);
  const notifications = inject(NotificationService);
  const http = inject(HttpClient);

  await clerk.initialize();
  if (!clerk.signedIn()) {
    return router.createUrlTree(['/login']);
  }

  const id = route.paramMap.get('id');
  if (!id) return router.createUrlTree(['/dashboard']);

  const token = await clerk.token();
  try {
    await firstValueFrom(
      http.get(`/api/group/${encodeURIComponent(id)}`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
    );
    return true;
  } catch (error) {
    const httpError = error as HttpErrorResponse;
    notifications.error(
      httpError.status === 403
        ? 'You do not have access to this group.'
        : 'This group is unavailable.',
    );
    return router.createUrlTree(['/dashboard']);
  }
};
