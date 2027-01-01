import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { JobService, RiderJob, futureScheduleLabel } from '../../services/job.service';
import { LivePoint, LocationShareService } from '../../services/location-share.service';
import { RiderSessionService } from '../../services/rider-session.service';

@Component({
  selector: 'app-trip',
  imports: [RouterLink],
  templateUrl: './trip.component.html',
  styleUrl: './trip.component.css'
})
export class TripComponent implements OnInit, OnDestroy {
  job: RiderJob | null = null;
  point: LivePoint | null = null;
  mapUrl: SafeResourceUrl | null = null;
  sharing = false;
  accepting = false;
  accepted = false;
  message = '';
  error = '';

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private jobsApi = inject(JobService);
  private session = inject(RiderSessionService);
  private location = inject(LocationShareService);
  private sanitizer = inject(DomSanitizer);
  private watchId: number | null = null;
  private statusTimer: number | null = null;

  ngOnInit() {
    if (localStorage.getItem('ridio_rider_online') !== '1') {
      this.router.navigateByUrl('/home');
      return;
    }
    const rider = this.session.current();
    const reference = this.route.snapshot.paramMap.get('reference') || '';
    this.watchLocation();
    this.jobsApi.get(reference, rider?.id || '').subscribe({
      next: (job) => {
        this.job = job;
        this.accepted = !!rider && job.acceptedBy === rider.id;
        this.mapUrl = this.buildMapUrl(job);
        if (this.accepted) {
          this.startSharing();
          this.watchStatus();
        }
      },
      error: () => {
        this.error = 'That job is no longer available.';
      }
    });
  }

  ngOnDestroy() {
    this.location.stop();
    this.stopStatusWatch();
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
    }
  }

  get readyForPickup(): boolean {
    return this.accepted && !this.pickedUp && (this.job?.status || '').toLowerCase() === 'ready';
  }

  get pickedUp(): boolean {
    const status = (this.job?.status || '').toLowerCase();
    return status === 'out for delivery' || status === 'out_for_delivery' || status === 'delivered';
  }

  get delivered(): boolean {
    return (this.job?.status || '').toLowerCase() === 'delivered';
  }

  get closeToDrop(): boolean {
    const miles = this.dropDistanceMiles();
    return miles !== null && miles <= 0.1;
  }

  dropDistanceMiles(): number | null {
    if (
      !this.point
      || this.job?.dropoffLatitude == null
      || this.job?.dropoffLongitude == null
    ) {
      return null;
    }
    return this.milesBetween(
      this.point.latitude,
      this.point.longitude,
      this.job.dropoffLatitude,
      this.job.dropoffLongitude
    );
  }

  scheduleLabel(): string {
    return futureScheduleLabel(this.job?.scheduledDate);
  }

  distanceLabel(): string {
    if (this.job?.tripDistanceMiles == null) {
      return 'Distance unavailable';
    }
    return `${this.job.tripDistanceMiles.toFixed(1)} miles`;
  }

  accept() {
    const rider = this.session.current();
    if (!this.job || !rider || this.accepting || this.accepted) {
      return;
    }
    this.accepting = true;
    this.error = '';
    this.jobsApi.accept(this.job.reference, rider.id, rider.name).subscribe({
      next: () => {
        this.accepting = false;
        this.accepted = true;
        if (this.job) {
          this.job = { ...this.job, acceptedBy: rider.id, acceptedByName: rider.name };
        }
        this.message = this.readyForPickup
          ? 'Job accepted. Collect it from the kitchen.'
          : 'Job accepted. Wait until the kitchen marks it Ready.';
        this.startSharing();
        this.watchStatus();
      },
      error: () => {
        this.accepting = false;
        this.error = 'Could not accept that job.';
      }
    });
  }

  startSharing() {
    const rider = this.session.current();
    if (!this.job || !rider) {
      return;
    }
    this.error = '';
    this.sharing = true;
    this.location.start(
      this.job.reference,
      rider,
      (point) => {
        this.point = point;
        this.message = 'Live location is being sent.';
        if (this.job) {
          this.mapUrl = this.buildMapUrl(this.job);
        }
      },
      (message) => {
        this.error = message === 'Location permission is needed while you are online.'
          ? 'Location permission is needed to share the trip.'
          : message;
      }
    );
  }

  mark(action: 'Out for delivery' | 'Delivered') {
    if (!this.job || !this.accepted) {
      return;
    }
    if (action === 'Out for delivery' && !this.readyForPickup) {
      this.error = 'This order is not ready for pickup yet.';
      return;
    }
    if (action === 'Delivered' && !this.closeToDrop) {
      this.error = 'Move closer to the drop to mark this order delivered.';
      return;
    }
    this.error = '';
    this.jobsApi.updateStatus(this.job.reference, action).subscribe({
      next: (order) => {
        if (!this.job) {
          return;
        }
        const status = order?.status || (action === 'Delivered' ? 'Delivered' : 'Out for delivery');
        this.job = { ...this.job, status };
        this.error = '';
        this.message = action === 'Delivered' ? 'Order marked delivered.' : 'Order is out for delivery.';
        if (action === 'Delivered') {
          this.location.stop();
          this.sharing = false;
          this.stopStatusWatch();
        } else {
          this.watchStatus();
        }
      },
      error: (err) => {
        const serverMessage = String(err?.error?.message || '').trim();
        this.error = action === 'Out for delivery'
          ? 'This order is not ready for pickup yet.'
          : (serverMessage || 'Could not update the order status.');
      }
    });
  }

  private watchStatus() {
    if (this.statusTimer !== null || this.delivered) {
      return;
    }
    this.statusTimer = window.setInterval(() => this.refreshJob(), 5000);
  }

  private stopStatusWatch() {
    if (this.statusTimer !== null) {
      window.clearInterval(this.statusTimer);
      this.statusTimer = null;
    }
  }

  private refreshJob() {
    const rider = this.session.current();
    const reference = this.job?.reference || this.route.snapshot.paramMap.get('reference') || '';
    if (!reference || this.delivered) {
      this.stopStatusWatch();
      return;
    }
    this.jobsApi.get(reference, rider?.id || '').subscribe({
      next: (job) => {
        const wasReady = this.readyForPickup;
        this.job = job;
        this.accepted = !!rider && job.acceptedBy === rider.id;
        if (!wasReady && this.readyForPickup) {
          this.message = 'The order is Ready. Collect it from the kitchen.';
        }
        if (this.delivered) {
          this.stopStatusWatch();
        }
      },
      error: () => undefined
    });
  }

  private watchLocation() {
    if (!navigator.geolocation) {
      return;
    }
    this.watchId = navigator.geolocation.watchPosition(
      (position) => {
        const next = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy ?? null,
          updatedAt: new Date().toISOString()
        };
        const moved = !this.point
          || Math.abs(next.latitude - this.point.latitude) > 0.0003
          || Math.abs(next.longitude - this.point.longitude) > 0.0003;
        this.point = next;
        if (moved && this.job) {
          this.mapUrl = this.buildMapUrl(this.job);
        }
      },
      () => undefined,
      { enableHighAccuracy: true, maximumAge: 4000, timeout: 10000 }
    );
  }

  private buildMapUrl(job: RiderJob): SafeResourceUrl | null {
    if (
      job.pickupLatitude == null || job.pickupLongitude == null
      || job.dropoffLatitude == null || job.dropoffLongitude == null
    ) {
      return null;
    }
    const pickup = `${job.pickupLatitude},${job.pickupLongitude}`;
    const dropoff = `${job.dropoffLatitude},${job.dropoffLongitude}`;
    const rider = this.point ? `${this.point.latitude},${this.point.longitude}` : '';
    const points = [
      { latitude: job.pickupLatitude, longitude: job.pickupLongitude },
      { latitude: job.dropoffLatitude, longitude: job.dropoffLongitude }
    ];
    if (this.point) {
      points.push(this.point);
    }
    const zoom = this.mapZoom(points);
    const url = rider
      ? `https://maps.google.com/maps?saddr=${encodeURIComponent(rider)}&daddr=${encodeURIComponent(`${pickup} to:${dropoff}`)}&dirflg=d&z=${zoom}&output=embed`
      : `https://maps.google.com/maps?saddr=${encodeURIComponent(pickup)}&daddr=${encodeURIComponent(dropoff)}&dirflg=d&z=${zoom}&output=embed`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  private milesBetween(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const toRadians = (degrees: number) => degrees * Math.PI / 180;
    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2
      + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * 3958.8 * Math.asin(Math.min(1, Math.sqrt(a)));
  }

  private mapZoom(points: { latitude: number; longitude: number }[]): number {
    const lats = points.map((point) => point.latitude);
    const lngs = points.map((point) => point.longitude);
    const midLat = (Math.max(...lats) + Math.min(...lats)) / 2;
    const latSpan = Math.max(...lats) - Math.min(...lats);
    const lngSpan = (Math.max(...lngs) - Math.min(...lngs)) * Math.cos(midLat * Math.PI / 180);
    const span = Math.max(latSpan, lngSpan, 0.008) * 1.8;
    const zoom = Math.round(Math.log2(180 / span));
    return Math.min(14, Math.max(12, zoom));
  }
}
