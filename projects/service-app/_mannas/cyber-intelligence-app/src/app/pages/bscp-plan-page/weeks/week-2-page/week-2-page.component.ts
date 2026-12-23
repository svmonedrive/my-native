import { Component, inject } from '@angular/core';
import { SectionViewService } from '../../../../components/section-panel';

/** Week 2's own content, loaded by the week shell; shows the topic picked in the shell's panel. */
@Component({
  selector: 'app-week-2-page',
  templateUrl: './week-2-page.component.html',
})
export class Week2PageComponent {
  protected readonly view = inject(SectionViewService);
}
