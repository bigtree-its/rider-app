import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { RiderSession, Vehicle } from './rider-session.service';

export interface RiderAddress {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  postcode: string;
}

export interface RiderProfile {
  riderId: string;
  name: string;
  mobile: string;
  email?: string;
  vehicle: Vehicle;
  address?: RiderAddress;
  registration?: string;
  licenceLastEight?: string;
  licenceVerified?: boolean;
}

export interface RiderAuthResponse {
  token: string;
  rider: RiderProfile;
}

export interface RiderAuthStartResponse {
  needsPasscode: boolean;
  needsEmail: boolean;
}

export interface RiderResetCodeResponse {
  message?: string;
  email?: string;
}

export interface UpdateRiderRequest {
  name: string;
  mobile: string;
  email: string;
  vehicle: Vehicle;
  address: RiderAddress;
  registration: string;
}

export interface BecomeRiderRequest {
  name: string;
  mobile: string;
  email: string;
  vehicle: Vehicle;
  address: RiderAddress;
  registration: string;
  licenceLastEight: string;
  checkCode?: string;
  passcode: string;
}

@Injectable({ providedIn: 'root' })
export class RiderService {
  private http = inject(HttpClient);

  become(profile: BecomeRiderRequest) {
    return this.http.post<RiderProfile>(environment.RidersUrl, profile);
  }

  startLogin(mobile: string) {
    return this.http.post<RiderAuthStartResponse>(`${environment.RidersUrl}/auth/start`, { mobile });
  }

  login(mobile: string, passcode: string) {
    return this.http.post<RiderAuthResponse>(`${environment.RidersUrl}/auth/login`, { mobile, passcode });
  }

  setPasscode(mobile: string, passcode: string, licenceLastEight: string, email?: string) {
    return this.http.post<RiderAuthResponse>(`${environment.RidersUrl}/auth/passcode`, {
      mobile,
      passcode,
      licenceLastEight,
      email
    });
  }

  requestReset(mobile: string) {
    return this.http.post<RiderResetCodeResponse>(`${environment.RidersUrl}/auth/reset/code`, { mobile });
  }

  resetPasscode(mobile: string, code: string, passcode: string) {
    return this.http.post<RiderAuthResponse>(`${environment.RidersUrl}/auth/reset`, { mobile, code, passcode });
  }

  me() {
    return this.http.get<RiderProfile>(`${environment.RidersUrl}/me`);
  }

  update(profile: UpdateRiderRequest) {
    return this.http.put<RiderProfile>(`${environment.RidersUrl}/me`, profile);
  }

  toSession(rider: RiderProfile, token: string): RiderSession {
    return {
      id: rider.riderId || rider.mobile,
      name: rider.name,
      mobile: rider.mobile,
      vehicle: rider.vehicle,
      token
    };
  }
}
