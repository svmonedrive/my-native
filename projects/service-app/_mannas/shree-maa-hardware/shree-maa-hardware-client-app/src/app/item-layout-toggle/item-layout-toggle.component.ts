import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { ItemLayoutService } from '../services/item-layout';
import { ItemsService } from '../services/items';

/**
 * Header button that switches the select-item page's groups between 2 sideways-scrolling rows and a wrapping
 * list. Shown only on that page, and only when the admin has made item groups (without groups there is one list).
 */
@Component({
  selector: 'app-item-layout-toggle',
  templateUrl: './item-layout-toggle.component.html',
  styleUrl: './item-layout-toggle.component.scss',
})
export class ItemLayoutToggleComponent {
  private readonly router = inject(Router);
  private readonly items = inject(ItemsService);
  protected readonly layout = inject(ItemLayoutService);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  protected readonly visible = computed(
    () => this.url().split(/[?#]/)[0].endsWith('/select-item-page') && this.items.groups().length > 0,
  );
}
