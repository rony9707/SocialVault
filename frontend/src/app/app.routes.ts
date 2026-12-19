import { Routes } from '@angular/router';
import { DashboardComponent } from './pages/dashboard/dashboard';
import { LoginComponent } from './pages/login/login.component';
import { GroupComponent } from './pages/group/group';
import { ProfileComponent } from './pages/profile/profile';
import { groupAccessGuard } from './core/guards/group-access.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'login', component: LoginComponent },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'groups/:id', component: GroupComponent, canActivate: [groupAccessGuard] },
  { path: 'profile', component: ProfileComponent },
  { path: '**', redirectTo: 'dashboard' },
];
