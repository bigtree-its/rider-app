import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { JobService, RiderJob, futureScheduleLabel } from '../../services/job.service';
import { LivePoint, LocationShareService } from '../../services/location-share.service';
import { RiderSession, RiderSessionService } from '../../services/rider-session.service';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit, OnDestroy {
  rider: RiderSession | null = null;
  online = false;
  loading = false;
  refreshing = false;
  jobs: RiderJob[] = [];
  point: LivePoint | null = null;
  locationError = '';
  jobsError = '';

  private session = inject(RiderSessionService);
  private jobsApi = inject(JobService);
  private location = inject(LocationShareService);
  private router = inject(Router);
  private lastJobPoint: LivePoint | null = null;
  private jobsTimer: number | null = null;

  ngOnInit() {
    this.rider = this.session.current();
    this.online = localStorage.getItem('ridio_rider_online') === '1';
    if (this.online) {
      this.startLocation();
    }
  }

  ngOnDestroy() {
    this.stopJobsTimer();
  }

  toggleOnline() {
    this.online = !this.online;
    localStorage.setItem('ridio_rider_online', this.online ? '1' : '0');
    if (this.online) {
      this.startLocation();
    } else {
      this.jobs = [];
      this.point = null;
      this.loading = false;
      this.refreshing = false;
      this.locationError = '';
      this.jobsError = '';
      this.lastJobPoint = null;
      this.stopJobsTimer();
      this.location.stopOnline();
    }
  }

  refreshJobs() {
    this.loadJobs(true);
  }

  loadJobs(force = false) {
    if (!this.online || !this.point) {
      return;
    }
    this.loading = !this.jobs.length;
    this.refreshing = force;
    this.jobsError = '';
    this.jobsApi.list(this.point.latitude, this.point.longitude, this.rider?.id || '').subscribe({
      next: (jobs) => {
        if (!this.online) {
          return;
        }
        this.jobs = jobs;
        this.lastJobPoint = this.point;
        this.loading = false;
        this.refreshing = false;
      },
      error: () => {
        if (!this.online) {
          return;
        }
        this.jobsError = 'Could not load nearby delivery jobs.';
        this.loading = false;
        this.refreshing = false;
      }
    });
  }

  signOut() {
    this.stopJobsTimer();
    this.location.stopOnline();
    this.session.clear();
    localStorage.removeItem('ridio_rider_online');
    this.router.navigateByUrl('/');
  }

  scheduleLabel(job: RiderJob): string {
    return futureScheduleLabel(job.scheduledDate);
  }

  distanceLabel(job: RiderJob): string {
    const parts: string[] = [];
    if (job.pickupDistanceMiles != null) {
      parts.push(`${job.pickupDistanceMiles.toFixed(1)} miles to pickup`);
    }
    if (job.dropoffDistanceMiles != null) {
      parts.push(`${job.dropoffDistanceMiles.toFixed(1)} miles to drop`);
    }
    if (job.tripDistanceMiles != null) {
      parts.push(`${job.tripDistanceMiles.toFixed(1)} mile trip`);
    }
    return parts.join(' · ');
  }

  private startLocation() {
    if (!this.rider) {
      return;
    }
    this.locationError = '';
    this.location.lastKnown(this.rider.id).subscribe({
      next: (point) => {
        if (!this.online || this.point || !Number.isFinite(point.latitude) || !Number.isFinite(point.longitude)) {
          return;
        }
        this.applyPoint(point);
      }
    });
    this.location.startOnline(
      this.rider,
      (point) => {
        if (!this.online) {
          return;
        }
        this.applyPoint(point);
      },
      (message) => {
        if (!this.point) {
          this.locationError = message;
        }
      }
    );
  }

  private applyPoint(point: LivePoint) {
    this.point = point;
    this.locationError = '';
    if (this.shouldReloadJobs(point)) {
      this.loadJobs();
    }
    this.startJobsTimer();
  }

  private shouldReloadJobs(point: LivePoint): boolean {
    if (!this.lastJobPoint) {
      return true;
    }
    return Math.abs(point.latitude - this.lastJobPoint.latitude) > 0.003
      || Math.abs(point.longitude - this.lastJobPoint.longitude) > 0.003;
  }

  private startJobsTimer() {
    if (this.jobsTimer !== null) {
      return;
    }
    this.jobsTimer = window.setInterval(() => this.loadJobs(), 15000);
  }

  private stopJobsTimer() {
    if (this.jobsTimer !== null) {
      window.clearInterval(this.jobsTimer);
      this.jobsTimer = null;
    }
  }
}
