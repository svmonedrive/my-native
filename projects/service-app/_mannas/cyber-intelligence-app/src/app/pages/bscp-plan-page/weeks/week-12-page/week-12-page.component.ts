import { Component, inject } from '@angular/core';
import { WeekViewService } from '../week-view.service';

/** Week 12's own content, loaded by the week shell; shows the topic picked in the shell's panel. */
@Component({
  selector: 'app-week-12-page',
  templateUrl: './week-12-page.component.html',
})
export class Week12PageComponent {
  protected readonly view = inject(WeekViewService);
}
