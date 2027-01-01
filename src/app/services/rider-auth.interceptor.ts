import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { RiderSessionService } from './rider-session.service';

function isRiderApi(url: string): boolean {
  return [
    environment.RidersUrl,
    environment.RiderJobsUrl,
    environment.RiderLocationsUrl
  ].some((base) => !!base && url.startsWith(base));
}

export const riderAuthInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(RiderSessionService);
  const router = inject(Router);
  const token = session.token();
  const authReq = token && isRiderApi(req.url)
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && isRiderApi(req.url) && !req.url.includes('/riders/auth/')) {
        session.clear();
        void router.navigateByUrl('/login');
      }
      return throwError(() => err);
    })
  );
};
