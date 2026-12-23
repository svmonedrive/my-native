import { Component, inject } from '@angular/core';
import { SectionViewService } from '../../../../components/section-panel';

/** Week 11's own content, loaded by the week shell; shows the topic picked in the shell's panel. */
@Component({
  selector: 'app-week-11-page',
  templateUrl: './week-11-page.component.html',
})
export class Week11PageComponent {
  protected readonly view = inject(SectionViewService);
}
