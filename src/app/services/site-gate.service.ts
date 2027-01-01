import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';

const GATE_KEY = 'o_gate';

@Injectable({ providedIn: 'root' })
export class SiteGateService {
  private http = inject(HttpClient);

  granted(): boolean {
    return localStorage.getItem(GATE_KEY) === 'ok';
  }

  verify(pin: string): Observable<{ ok: boolean }> {
    return this.http.post<{ ok: boolean }>(
      environment.SiteGateUrl,
      { pin }
    ).pipe(tap(() => localStorage.setItem(GATE_KEY, 'ok')));
  }
}
