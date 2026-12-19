import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ClerkService } from '../../shared/services/clerk.service';
import { NotificationService } from '../../shared/services/notification.service';

export const groupAccessGuard: CanActivateFn = async (route) => {
  const clerk = inject(ClerkService);
  const router = inject(Router);
  const notifications = inject(NotificationService);

  await clerk.initialize();
  if (!clerk.signedIn()) {
    return router.createUrlTree(['/login']);
  }

  const id = route.paramMap.get('id');
  if (!id) return router.createUrlTree(['/dashboard']);

  const token = await clerk.token();
  const response = await fetch(`/api/group/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (response.ok) return true;

  notifications.error(
    response.status === 403
      ? 'You do not have access to this group.'
      : 'This group is unavailable.',
  );
  return router.createUrlTree(['/dashboard']);
};
