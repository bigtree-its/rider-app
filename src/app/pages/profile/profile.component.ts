import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RiderProfile, RiderService } from '../../services/rider.service';
import { RiderSessionService, Vehicle } from '../../services/rider-session.service';

@Component({
  selector: 'app-profile',
  imports: [FormsModule, RouterLink],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class ProfileComponent implements OnInit {
  profile: RiderProfile | null = null;
  editing = false;
  loading = true;
  saving = false;
  error = '';
  saved = '';

  name = '';
  mobile = '';
  email = '';
  addressLine1 = '';
  addressLine2 = '';
  city = '';
  postcode = '';
  vehicle: Vehicle = 'bike';
  registration = '';

  private riders = inject(RiderService);
  private session = inject(RiderSessionService);

  ngOnInit() {
    this.load();
  }

  startEdit() {
    this.fillForm();
    this.editing = true;
    this.error = '';
    this.saved = '';
  }

  cancelEdit() {
    this.fillForm();
    this.editing = false;
    this.error = '';
  }

  save() {
    const current = this.session.current();
    if (!current) {
      return;
    }
    const message = this.formError();
    if (message) {
      this.error = message;
      return;
    }
    this.saving = true;
    this.error = '';
    this.saved = '';
    this.riders.update({
      name: this.name.trim(),
      mobile: this.mobile.replace(/\s/g, ''),
      email: this.email.trim().toLowerCase(),
      vehicle: this.vehicle,
      address: {
        addressLine1: this.addressLine1.trim(),
        addressLine2: this.addressLine2.trim(),
        city: this.city.trim(),
        postcode: this.postcode.trim().toUpperCase()
      },
      registration: this.registration.replace(/\s/g, '').toUpperCase()
    }).subscribe({
      next: (rider) => {
        this.profile = rider;
        this.session.save(this.riders.toSession(rider, current.token));
        this.editing = false;
        this.saving = false;
        this.saved = 'Profile saved.';
      },
      error: (err: HttpErrorResponse) => {
        this.saving = false;
        this.error = err.error?.message || 'We could not save your profile. Try again.';
      }
    });
  }

  addressText() {
    const address = this.profile?.address;
    if (!address) {
      return '';
    }
    return [address.addressLine1, address.addressLine2, address.city, address.postcode]
      .filter(Boolean)
      .join(', ');
  }

  private load() {
    const current = this.session.current();
    if (!current) {
      this.loading = false;
      this.error = 'Sign in to see your profile.';
      return;
    }
    this.riders.me().subscribe({
      next: (rider) => {
        this.profile = rider;
        this.session.save(this.riders.toSession(rider, current.token));
        this.fillForm();
        this.loading = false;
      },
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        this.error = err.error?.message || 'We could not load your profile. Try again.';
      }
    });
  }

  private fillForm() {
    this.name = this.profile?.name || '';
    this.mobile = this.profile?.mobile || '';
    this.email = this.profile?.email || '';
    this.addressLine1 = this.profile?.address?.addressLine1 || '';
    this.addressLine2 = this.profile?.address?.addressLine2 || '';
    this.city = this.profile?.address?.city || '';
    this.postcode = this.profile?.address?.postcode || '';
    this.vehicle = this.profile?.vehicle || 'bike';
    this.registration = this.profile?.registration || '';
  }

  private formError() {
    if (this.name.trim().length < 2 || this.mobile.replace(/\s/g, '').length < 8) {
      return 'Enter your name and mobile number.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email.trim())) {
      return 'Enter your email address.';
    }
    if (this.addressLine1.trim().length < 5 || this.city.trim().length < 2 || this.postcode.trim().length < 5) {
      return 'Enter address line 1, city, and postcode.';
    }
    if (this.registration.replace(/\s/g, '').length < 2) {
      return 'Enter the vehicle registration.';
    }
    return '';
  }
}
