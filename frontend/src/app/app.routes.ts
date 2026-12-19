import { Routes } from '@angular/router';
import { DashboardComponent } from './pages/dashboard/dashboard';
import { LoginComponent } from './pages/login/login.component';
import { GroupComponent } from './pages/group/group';
import { ProfileComponent } from './pages/profile/profile';
import { groupResolver } from './core/resolvers/group.resolver';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'login', component: LoginComponent },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'groups/:id', component: GroupComponent, resolve: { group: groupResolver } },
  { path: 'profile', component: ProfileComponent },
  { path: '**', redirectTo: 'dashboard' },
];
