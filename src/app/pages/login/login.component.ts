import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { RiderService } from '../../services/rider.service';
import { RiderSessionService } from '../../services/rider-session.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent implements OnInit {
  mobile = '';
  email = '';
  passcode = '';
  confirmPasscode = '';
  licenceLastEight = '';
  code = '';
  resetEmail = '';
  needsEmail = false;
  step: 'mobile' | 'passcode' | 'set' | 'reset' = 'mobile';
  checking = false;
  error = '';

  private riders = inject(RiderService);
  private session = inject(RiderSessionService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  ngOnInit() {
    if (this.session.current()) {
      void this.router.navigateByUrl('/home');
      return;
    }
    const mobile = String(this.route.snapshot.queryParamMap.get('mobile') || '').replace(/\s/g, '');
    if (mobile.length >= 8) {
      this.mobile = mobile;
      this.startLogin();
    }
  }

  submit() {
    if (this.step === 'mobile') {
      this.startLogin();
      return;
    }
    if (this.step === 'set') {
      this.savePasscode();
      return;
    }
    if (this.step === 'reset') {
      this.saveReset();
      return;
    }
    this.signIn();
  }

  changeMobile() {
    this.step = 'mobile';
    this.email = '';
    this.passcode = '';
    this.confirmPasscode = '';
    this.licenceLastEight = '';
    this.code = '';
    this.resetEmail = '';
    this.needsEmail = false;
    this.error = '';
  }

  forgotPasscode() {
    const mobile = this.mobile.replace(/\s/g, '');
    this.checking = true;
    this.error = '';
    this.riders.requestReset(mobile).subscribe({
      next: (result) => {
        this.checking = false;
        this.code = '';
        this.passcode = '';
        this.confirmPasscode = '';
        this.resetEmail = result.email || '';
        this.step = 'reset';
      },
      error: (err: HttpErrorResponse) => {
        this.checking = false;
        this.error = err.error?.message || 'We could not send a reset code. Try again.';
      }
    });
  }

  heading() {
    if (this.step === 'set') {
      return 'Set a passcode';
    }
    if (this.step === 'reset') {
      return 'Reset passcode';
    }
    if (this.step === 'passcode') {
      return 'Enter your passcode';
    }
    return 'Start riding';
  }

  private startLogin() {
    const mobile = this.mobile.replace(/\s/g, '');
    if (mobile.length < 8) {
      this.error = 'Enter your mobile number.';
      return;
    }
    this.checking = true;
    this.error = '';
    this.riders.startLogin(mobile).subscribe({
      next: (result) => {
        this.checking = false;
        this.mobile = mobile;
        this.email = '';
        this.passcode = '';
        this.confirmPasscode = '';
        this.licenceLastEight = '';
        this.needsEmail = !!result.needsEmail;
        this.step = result.needsPasscode ? 'set' : 'passcode';
      },
      error: (err: HttpErrorResponse) => {
        this.checking = false;
        this.error = err.error?.message || 'We could not start sign in. Try again.';
      }
    });
  }

  private signIn() {
    const mobile = this.mobile.replace(/\s/g, '');
    const passcode = this.passcode.replace(/\s/g, '');
    if (!/^\d{4}$/.test(passcode)) {
      this.error = 'Enter your 4-digit passcode.';
      return;
    }
    this.checking = true;
    this.error = '';
    this.riders.login(mobile, passcode).subscribe({
      next: (result) => {
        this.session.save(this.riders.toSession(result.rider, result.token));
        void this.router.navigateByUrl('/home');
      },
      error: (err: HttpErrorResponse) => {
        this.checking = false;
        if (err.status === 409 && err.error?.needsPasscode) {
          this.step = 'set';
          this.passcode = '';
          this.error = '';
          return;
        }
        this.error = err.error?.message || 'That passcode is not right.';
      }
    });
  }

  private savePasscode() {
    const mobile = this.mobile.replace(/\s/g, '');
    const email = this.email.trim().toLowerCase();
    const passcode = this.passcode.replace(/\s/g, '');
    const confirmPasscode = this.confirmPasscode.replace(/\s/g, '');
    const licenceLastEight = this.licenceLastEight.replace(/\s/g, '').toUpperCase();
    if (this.needsEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.error = 'Enter your email address.';
      return;
    }
    if (!/^\d{4}$/.test(passcode)) {
      this.error = 'Choose a 4-digit passcode.';
      return;
    }
    if (passcode !== confirmPasscode) {
      this.error = 'The passcodes do not match.';
      return;
    }
    if (licenceLastEight.length !== 8) {
      this.error = 'Enter the last 8 characters of your licence.';
      return;
    }
    this.checking = true;
    this.error = '';
    this.riders.setPasscode(mobile, passcode, licenceLastEight, this.needsEmail ? email : undefined).subscribe({
      next: (result) => {
        this.session.save(this.riders.toSession(result.rider, result.token));
        void this.router.navigateByUrl('/home');
      },
      error: (err: HttpErrorResponse) => {
        this.checking = false;
        this.error = err.error?.message || 'We could not save that passcode. Try again.';
      }
    });
  }

  private saveReset() {
    const mobile = this.mobile.replace(/\s/g, '');
    const code = this.code.replace(/\s/g, '');
    const passcode = this.passcode.replace(/\s/g, '');
    const confirmPasscode = this.confirmPasscode.replace(/\s/g, '');
    if (!/^\d{6}$/.test(code)) {
      this.error = 'Enter the 6-digit code.';
      return;
    }
    if (!/^\d{4}$/.test(passcode)) {
      this.error = 'Choose a 4-digit passcode.';
      return;
    }
    if (passcode !== confirmPasscode) {
      this.error = 'The passcodes do not match.';
      return;
    }
    this.checking = true;
    this.error = '';
    this.riders.resetPasscode(mobile, code, passcode).subscribe({
      next: (result) => {
        this.session.save(this.riders.toSession(result.rider, result.token));
        void this.router.navigateByUrl('/home');
      },
      error: (err: HttpErrorResponse) => {
        this.checking = false;
        this.error = err.error?.message || 'That code is invalid or has expired.';
      }
    });
  }
}
