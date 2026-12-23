import { Component, inject } from '@angular/core';
import { SectionViewService } from '../../../../components/section-panel';

/** Week 6's own content, loaded by the week shell; shows the topic picked in the shell's panel. */
@Component({
  selector: 'app-week-6-page',
  templateUrl: './week-6-page.component.html',
})
export class Week6PageComponent {
  protected readonly view = inject(SectionViewService);
}
