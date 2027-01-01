import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { RiderSession } from './rider-session.service';

export interface LivePoint {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  updatedAt: string;
}

@Injectable({ providedIn: 'root' })
export class LocationShareService {
  private http = inject(HttpClient);
  private watchId: number | null = null;
  private timer: number | null = null;
  private latest: LivePoint | null = null;
  private lastPushed: { latitude: number; longitude: number; orderReference: string | null } | null = null;
  private rider: RiderSession | null = null;
  private orderReference: string | null = null;
  private onlineTracking = false;
  private tripTracking = false;
  private onPoint: ((point: LivePoint) => void) | null = null;
  private onError: ((message: string) => void) | null = null;
  private highAccuracy = true;

  startOnline(
    rider: RiderSession,
    onPoint?: (point: LivePoint) => void,
    onError?: (message: string) => void
  ) {
    this.onlineTracking = true;
    this.rider = rider;
    if (onPoint) {
      this.onPoint = onPoint;
    }
    if (onError) {
      this.onError = onError;
    }
    this.ensureWatching();
  }

  stopOnline() {
    this.onlineTracking = false;
    if (!this.tripTracking) {
      this.stopWatching();
    }
  }

  start(orderReference: string, rider: RiderSession, onPoint: (point: LivePoint) => void, onError: (message: string) => void) {
    this.tripTracking = true;
    this.orderReference = orderReference;
    this.rider = rider;
    this.onPoint = onPoint;
    this.onError = onError;
    this.ensureWatching();
    this.restartTimer();
    this.push(true);
  }

  stop() {
    this.tripTracking = false;
    this.orderReference = null;
    if (!this.onlineTracking) {
      this.stopWatching();
      return;
    }
    this.restartTimer();
  }

  lastKnown(riderId: string): Observable<LivePoint> {
    return this.http.get<{
      latitude?: number;
      longitude?: number;
      accuracy?: number | null;
      updatedAt?: string;
    }>(`${environment.RiderLocationsUrl}/rider/${encodeURIComponent(riderId)}`).pipe(
      map((location) => ({
        latitude: Number(location.latitude),
        longitude: Number(location.longitude),
        accuracy: location.accuracy ?? null,
        updatedAt: location.updatedAt || new Date().toISOString()
      }))
    );
  }

  private ensureWatching() {
    if (!navigator.geolocation) {
      this.onError?.('This phone cannot share a live location.');
      return;
    }
    if (this.watchId === null) {
      this.watchId = navigator.geolocation.watchPosition(
        (position) => {
          const firstFix = !this.latest;
          this.latest = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy ?? null,
            updatedAt: new Date().toISOString()
          };
          this.onPoint?.(this.latest);
          if (firstFix) {
            this.push();
          }
        },
        () => this.handleLocationError(),
        this.highAccuracy
          ? { enableHighAccuracy: true, maximumAge: 5000, timeout: 8000 }
          : { enableHighAccuracy: false, maximumAge: 60000, timeout: 15000 }
      );
    }
    this.restartTimer();
    if (this.latest) {
      this.onPoint?.(this.latest);
    }
    this.push(this.tripTracking);
  }

  private restartTimer() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    const interval = this.tripTracking ? 5000 : 10000;
    this.timer = window.setInterval(() => this.push(this.tripTracking), interval);
  }

  private stopWatching() {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.latest = null;
    this.lastPushed = null;
    this.rider = null;
    this.onPoint = null;
    this.onError = null;
    this.highAccuracy = true;
  }

  private handleLocationError() {
    if (this.highAccuracy && this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
      this.highAccuracy = false;
      this.ensureWatching();
      return;
    }
    this.onError?.('Location permission is needed while you are online.');
  }

  private coordinatesChanged() {
    if (!this.latest) {
      return false;
    }
    if (!this.lastPushed) {
      return true;
    }
    return this.lastPushed.latitude !== this.latest.latitude
      || this.lastPushed.longitude !== this.latest.longitude
      || this.lastPushed.orderReference !== this.orderReference;
  }

  private push(force = false) {
    if (!this.latest || !this.rider || (!force && !this.coordinatesChanged())) {
      return;
    }
    const latitude = this.latest.latitude;
    const longitude = this.latest.longitude;
    const orderReference = this.orderReference;
    const body: Record<string, string | number | null> = {
      riderId: this.rider.id,
      riderName: this.rider.name,
      vehicle: this.rider.vehicle,
      latitude,
      longitude,
      accuracy: this.latest.accuracy
    };
    if (orderReference) {
      body['orderReference'] = orderReference;
    }
    const previous = this.lastPushed;
    this.lastPushed = { latitude, longitude, orderReference };
    this.http.post(environment.RiderLocationsUrl, body).subscribe({
      error: () => {
        this.lastPushed = previous;
        this.onError?.('Could not send the live location to the server.');
      }
    });
  }
}
