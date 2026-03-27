import { Routes } from '@angular/router';

import { HomeComponent } from './pages/home/home.component';
import { ClassifyComponent } from './pages/classify/classify.component';
import { HistoryComponent } from './pages/history/history.component';
import { SigninComponent } from './pages/signin/signin.component';
import { SignupComponent } from './pages/signup/signup.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'classify', component: ClassifyComponent },
  { path: 'history', component: HistoryComponent },
  { path: 'signin', component: SigninComponent },
  { path: 'signup', component: SignupComponent },
  { path: '**', redirectTo: '' }
];
