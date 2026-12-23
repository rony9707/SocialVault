import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { ClerkService } from '../../shared/services/clerk.service';
import { environment } from '../../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api')) {
    return next(req);
  }

  const backendUrl = environment.apiUrl
    ? `${environment.apiUrl}${req.url.slice('/api'.length)}`
    : req.url;
  const apiRequest = req.url === backendUrl
    ? req
    : req.clone({ url: backendUrl });

  if (apiRequest.headers.has('Authorization')) {
    return next(apiRequest);
  }

  const clerk = inject(ClerkService);
  return from(clerk.token()).pipe(
    switchMap((token) =>
      next(
        token
          ? apiRequest.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
          : apiRequest,
      ),
    ),
  );
};
