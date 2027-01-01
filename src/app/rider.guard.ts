import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { RiderSessionService } from './services/rider-session.service';

export const riderGuard: CanActivateFn = () => {
  const session = inject(RiderSessionService);
  const router = inject(Router);
  return session.current() ? true : router.createUrlTree(['/login']);
};
