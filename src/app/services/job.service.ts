import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../environments/environment';

export interface RiderJob {
  reference: string;
  status: string;
  kitchenName: string;
  kitchenAddress: string;
  kitchenPostcode?: string;
  customerName: string;
  customerAddress: string;
  customerPostcode?: string;
  total: number;
  scheduledDate?: string | null;
  pickupLatitude?: number | null;
  pickupLongitude?: number | null;
  dropoffLatitude?: number | null;
  dropoffLongitude?: number | null;
  pickupDistanceMiles?: number | null;
  dropoffDistanceMiles?: number | null;
  nearbyDistanceMiles?: number | null;
  tripDistanceMiles?: number | null;
  acceptedBy?: string | null;
  acceptedByName?: string;
  sample?: boolean;
}

interface NearbyJobsResponse {
  radiusMiles: number;
  jobs: RiderJob[];
}

export function futureScheduleLabel(scheduledDate?: string | null): string {
  if (!scheduledDate) {
    return '';
  }
  const when = new Date(scheduledDate);
  if (Number.isNaN(when.getTime())) {
    return '';
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const day = new Date(when);
  day.setHours(0, 0, 0, 0);
  if (day.getTime() <= today.getTime()) {
    return '';
  }
  const label = when.toLocaleString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit'
  });
  return `Scheduled for ${label}`;
}

@Injectable({ providedIn: 'root' })
export class JobService {
  private http = inject(HttpClient);

  list(latitude: number, longitude: number, riderId: string): Observable<RiderJob[]> {
    const params = new HttpParams()
      .set('latitude', String(latitude))
      .set('longitude', String(longitude))
      .set('riderId', riderId);
    return this.http.get<NearbyJobsResponse>(environment.RiderJobsUrl, { params }).pipe(
      map((result) => result.jobs || []),
      catchError(() => throwError(() => new Error('Could not load nearby delivery jobs.')))
    );
  }

  get(reference: string, riderId: string, latitude?: number, longitude?: number): Observable<RiderJob> {
    let params = new HttpParams().set('riderId', riderId);
    if (latitude !== undefined && longitude !== undefined) {
      params = params.set('latitude', String(latitude)).set('longitude', String(longitude));
    }
    return this.http.get<RiderJob>(`${environment.RiderJobsUrl}/${encodeURIComponent(reference)}`, { params });
  }

  accept(reference: string, riderId: string, riderName: string): Observable<unknown> {
    return this.http.post(
      `${environment.RiderJobsUrl}/${encodeURIComponent(reference)}/accept`,
      { riderId, riderName }
    );
  }

  updateStatus(reference: string, action: string): Observable<{ status?: string }> {
    return this.http.put<{ status?: string }>(
      `${environment.RiderJobsUrl}/${encodeURIComponent(reference)}/status`,
      { action }
    );
  }
}
