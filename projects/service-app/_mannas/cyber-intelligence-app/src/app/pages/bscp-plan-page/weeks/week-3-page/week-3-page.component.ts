import { Component, inject } from '@angular/core';
import { WeekViewService } from '../week-view.service';

/** Week 3's own content, loaded by the week shell; shows the topic picked in the shell's panel. */
@Component({
  selector: 'app-week-3-page',
  templateUrl: './week-3-page.component.html',
})
export class Week3PageComponent {
  protected readonly view = inject(WeekViewService);
}
