import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SiteGateComponent } from './site-gate/site-gate.component';
import { LocationShareService } from './services/location-share.service';
import { RiderSessionService } from './services/rider-session.service';
import { SiteGateService } from './services/site-gate.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SiteGateComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  private siteGate = inject(SiteGateService);
  private session = inject(RiderSessionService);
  private location = inject(LocationShareService);
  gateOpen = this.siteGate.granted();

  constructor() {
    this.resumeOnlineLocation();
  }

  onGateGranted() {
    this.gateOpen = true;
    this.resumeOnlineLocation();
  }

  private resumeOnlineLocation() {
    const rider = this.session.current();
    if (this.gateOpen && rider && localStorage.getItem('ridio_rider_online') === '1') {
      this.location.startOnline(rider);
    }
  }
}
