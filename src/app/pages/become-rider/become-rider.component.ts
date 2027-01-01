import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { RiderService } from '../../services/rider.service';
import { RiderSessionService, Vehicle } from '../../services/rider-session.service';

@Component({
  selector: 'app-become-rider',
  imports: [FormsModule, RouterLink],
  templateUrl: './become-rider.component.html',
  styleUrl: './become-rider.component.css'
})
export class BecomeRiderComponent {
  readonly steps = ['You', 'Address', 'Vehicle', 'Licence', 'Passcode'];
  step = 0;

  name = '';
  mobile = '';
  email = '';
  addressLine1 = '';
  addressLine2 = '';
  city = '';
  postcode = '';
  vehicle: Vehicle = 'bike';
  registration = '';
  licenceLastEight = '';
  checkCode = '';
  passcode = '';
  confirmPasscode = '';
  readonly dvlaVerify = false;
  saving = false;
  error = '';

  private riders = inject(RiderService);
  private session = inject(RiderSessionService);
  private router = inject(Router);

  next() {
    const message = this.stepError();
    if (message) {
      this.error = message;
      return;
    }
    this.error = '';
    this.step += 1;
  }

  back() {
    this.error = '';
    this.step = Math.max(0, this.step - 1);
  }

  submit() {
    const message = this.stepError();
    if (message) {
      this.error = message;
      return;
    }
    this.saving = true;
    this.error = '';
    this.riders.become({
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
      registration: this.registration.replace(/\s/g, '').toUpperCase(),
      licenceLastEight: this.licenceLastEight.replace(/\s/g, '').toUpperCase(),
      checkCode: this.dvlaVerify ? this.checkCode.replace(/\s/g, '') : undefined,
      passcode: this.passcode.replace(/\s/g, '')
    }).subscribe({
      next: (rider) => {
        this.riders.login(rider.mobile, this.passcode.replace(/\s/g, '')).subscribe({
          next: (result) => {
            this.session.save(this.riders.toSession(result.rider, result.token));
            void this.router.navigateByUrl('/home');
          },
          error: () => {
            this.router.navigate(['/login'], { queryParams: { mobile: rider.mobile } });
          }
        });
      },
      error: (err: HttpErrorResponse) => {
        this.saving = false;
        this.error = err.error?.message || 'We could not save your rider details. Try again.';
      }
    });
  }

  private stepError() {
    if (this.step === 0) {
      if (this.name.trim().length < 2 || this.mobile.replace(/\s/g, '').length < 8) {
        return 'Enter your name and mobile number.';
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email.trim())) {
        return 'Enter your email address.';
      }
      return '';
    }
    if (this.step === 1) {
      return this.addressLine1.trim().length < 5 || this.city.trim().length < 2 || this.postcode.trim().length < 5
        ? 'Enter address line 1, city, and postcode.'
        : '';
    }
    if (this.step === 2) {
      return this.registration.replace(/\s/g, '').length < 2
        ? 'Enter the vehicle registration.'
        : '';
    }
    if (this.step === 3) {
      const lastEight = this.licenceLastEight.replace(/\s/g, '');
      if (lastEight.length !== 8) {
        return 'Enter the last 8 characters of your licence.';
      }
      if (this.dvlaVerify && this.checkCode.replace(/\s/g, '').length < 8) {
        return 'Enter the last 8 characters of your licence and the DVLA check code.';
      }
      return '';
    }
    const passcode = this.passcode.replace(/\s/g, '');
    if (!/^\d{4}$/.test(passcode)) {
      return 'Choose a 4-digit passcode.';
    }
    if (passcode !== this.confirmPasscode.replace(/\s/g, '')) {
      return 'The passcodes do not match.';
    }
    return '';
  }
}
