import { Component, inject } from '@angular/core';
import { SectionViewService } from '../../../../components/section-panel';

/** Week 7's own content, loaded by the week shell; shows the topic picked in the shell's panel. */
@Component({
  selector: 'app-week-7-page',
  templateUrl: './week-7-page.component.html',
})
export class Week7PageComponent {
  protected readonly view = inject(SectionViewService);
}
