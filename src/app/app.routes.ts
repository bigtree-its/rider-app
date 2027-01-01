import { Routes } from '@angular/router';
import { riderGuard } from './rider.guard';
import { LandingComponent } from './pages/landing/landing.component';
import { BecomeRiderComponent } from './pages/become-rider/become-rider.component';
import { LoginComponent } from './pages/login/login.component';
import { HomeComponent } from './pages/home/home.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { TripComponent } from './pages/trip/trip.component';

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'become-rider', component: BecomeRiderComponent },
  { path: 'login', component: LoginComponent },
  { path: 'home', component: HomeComponent, canActivate: [riderGuard] },
  { path: 'profile', component: ProfileComponent, canActivate: [riderGuard] },
  { path: 'trip/:reference', component: TripComponent, canActivate: [riderGuard] },
  { path: '**', redirectTo: '' }
];
