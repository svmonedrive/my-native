import { Component, inject } from '@angular/core';
import { SectionViewService } from '../../../../components/section-panel';

/** Week 4's own content, loaded by the week shell; shows the topic picked in the shell's panel. */
@Component({
  selector: 'app-week-4-page',
  templateUrl: './week-4-page.component.html',
})
export class Week4PageComponent {
  protected readonly view = inject(SectionViewService);
}
