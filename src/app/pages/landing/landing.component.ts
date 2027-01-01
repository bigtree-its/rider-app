import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RiderSessionService } from '../../services/rider-session.service';

@Component({
  selector: 'app-landing',
  imports: [RouterLink],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.css'
})
export class LandingComponent {
  private session = inject(RiderSessionService);
  signedIn = !!this.session.current();
}
