import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, Output, inject } from '@angular/core';
import { SiteGateService } from '../services/site-gate.service';

@Component({
  selector: 'app-site-gate',
  templateUrl: './site-gate.component.html',
  styleUrl: './site-gate.component.css'
})
export class SiteGateComponent {
  @Output() granted = new EventEmitter<void>();

  pin = '';
  checking = false;
  error = '';

  private siteGate = inject(SiteGateService);

  onPin(value: string) {
    this.pin = value.replace(/\D/g, '').slice(0, 4);
    this.error = '';
  }

  submit() {
    if (this.pin.length !== 4 || this.checking) {
      return;
    }
    this.checking = true;
    this.error = '';
    this.siteGate.verify(this.pin).subscribe({
      next: () => this.granted.emit(),
      error: (err: HttpErrorResponse) => {
        this.checking = false;
        this.pin = '';
        this.error = err.error?.message || 'We could not check the pin. Try again.';
      }
    });
  }
}
