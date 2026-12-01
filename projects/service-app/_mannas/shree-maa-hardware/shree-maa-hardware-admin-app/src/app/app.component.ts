import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AppShellComponent, TabComponent, TabsComponent } from 'a-common-lib';

import { SaveStatusService } from './github/save-status.service';
import { HeaderToolbarComponent } from './header-toolbar';

interface NavTab {
  label: string;
  path: string;
}

@Component({
  imports: [RouterOutlet, AppShellComponent, HeaderToolbarComponent, TabsComponent, TabComponent],
  selector: 'app-root',
  styleUrl: './app.component.scss',
  templateUrl: './app.component.html',
})
export class AppComponent {
  private readonly router = inject(Router);
  protected readonly status = inject(SaveStatusService);

  protected readonly titleKey = 'service.shree-maa-hardware-admin.name';

  protected readonly navTabs: NavTab[] = [
    { label: 'Dashboard', path: 'dashboard' },
    { label: 'Stock details', path: 'stock-details' },
    { label: 'Item details', path: 'item-details' },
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

  protected openTab(index: number): void {
    const tab = this.navTabs[index];
    if (tab) void this.router.navigate(['/', tab.path]);
  }

  private firstSegment(url: string): string {
    return this.router.parseUrl(url).root.children['primary']?.segments[0]?.path ?? '';
  }
}
