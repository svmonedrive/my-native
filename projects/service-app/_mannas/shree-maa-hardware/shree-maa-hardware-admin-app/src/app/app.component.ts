import { Component, computed, inject, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import {
  AppShellComponent,
  EventBroadcastService,
  TabComponent,
  TabsComponent,
  TOAST_EVENT,
  ToasterComponent,
  ToastMessage,
} from 'a-common-lib';

import { HeaderToolbarComponent } from './header-toolbar';

interface NavTab {
  label: string;
  path: string;
}

@Component({
  imports: [RouterOutlet, AppShellComponent, HeaderToolbarComponent, TabsComponent, TabComponent, ToasterComponent],
  selector: 'app-root',
  styleUrl: './app.component.scss',
  templateUrl: './app.component.html',
})
export class AppComponent {
  private readonly router = inject(Router);
  private readonly toaster = viewChild.required(ToasterComponent);

  protected readonly titleKey = 'service.shree-maa-hardware-admin.name';

  protected readonly navTabs: NavTab[] = [
    { label: 'Dashboard', path: 'dashboard' },
    { label: 'Lot details', path: 'stock-details' },
    { label: 'Item details', path: 'item-details' },
    { label: 'Item group for Client', path: 'item-group' },
  ];

  /** First path segment of the current URL, e.g. "dashboard". */
  private readonly currentPath = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => this.firstSegment(e.urlAfterRedirects)),
    ),
    { initialValue: this.firstSegment(this.router.url) },
  );

  /** Tab that matches the URL; -1 when the route has no tab. */
  protected readonly selectedTab = computed(() =>
    this.navTabs.findIndex((tab) => tab.path === this.currentPath()),
  );

  constructor() {
    // Success/error messages broadcast from anywhere in the app are shown as toasts.
    inject(EventBroadcastService)
      .on<ToastMessage>(TOAST_EVENT)
      .pipe(takeUntilDestroyed())
      .subscribe((message) => this.toaster().show(message));
  }

  protected openTab(index: number): void {
    const tab = this.navTabs[index];
    if (tab) void this.router.navigate(['/', tab.path]);
  }

  private firstSegment(url: string): string {
    return this.router.parseUrl(url).root.children['primary']?.segments[0]?.path ?? '';
  }
}
