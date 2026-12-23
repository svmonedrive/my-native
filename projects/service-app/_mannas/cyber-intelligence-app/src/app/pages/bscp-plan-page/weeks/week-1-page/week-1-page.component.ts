import { Component, inject } from '@angular/core';
import { WeekViewService } from '../week-view.service';

/** Week 1's own content, loaded by the week shell; shows the topic picked in the shell's panel. */
@Component({
  selector: 'app-week-1-page',
  templateUrl: './week-1-page.component.html',
})
export class Week1PageComponent {
  protected readonly view = inject(WeekViewService);
}
