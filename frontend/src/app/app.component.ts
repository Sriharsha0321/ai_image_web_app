import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly user$ = this.authService.user$;

  constructor() {
    if (this.authService.isAuthenticated()) {
      this.authService.me().subscribe({
        error: () => {
          this.authService.logout();
        }
      });
    }
  }

  protected logout() {
    this.authService.logout();
    void this.router.navigateByUrl('/');
  }
}
