import { Injectable } from '@angular/core';

export type Vehicle = 'bike' | 'car' | 'scooter';

export interface RiderSession {
  id: string;
  name: string;
  mobile: string;
  vehicle: Vehicle;
  token: string;
}

const KEY = 'ridio_rider_session';

@Injectable({ providedIn: 'root' })
export class RiderSessionService {
  current(): RiderSession | null {
    try {
      const raw = localStorage.getItem(KEY);
      const session = raw ? JSON.parse(raw) as RiderSession : null;
      return session?.token ? session : null;
    } catch {
      return null;
    }
  }

  token(): string {
    return this.current()?.token || '';
  }

  save(session: RiderSession) {
    localStorage.setItem(KEY, JSON.stringify(session));
  }

  clear() {
    localStorage.removeItem(KEY);
  }
}
