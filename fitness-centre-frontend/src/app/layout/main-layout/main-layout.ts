import { Component, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { AppHeader } from '../app-header/app-header';
import { ViewportScroller } from '@angular/common';
import { AppFooter } from '../app-footer/app-footer';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, AppHeader, AppFooter],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.scss',
})
export class MainLayout {
  private readonly router = inject(Router);
  constructor() {
    // при переходе по #якорю (например /plans#faq) оставляем место под закреплённый хедер
    inject(ViewportScroller).setOffset([0, 72]);
  }
  readonly route = toSignal(
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      map(() => this.router.url)
    ),
    { initialValue: this.router.url }
  );
}