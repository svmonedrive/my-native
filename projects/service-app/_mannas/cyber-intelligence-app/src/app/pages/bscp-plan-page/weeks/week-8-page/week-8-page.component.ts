import { Component, inject } from '@angular/core';
import { SectionViewService } from '../../../../components/section-panel';

/** Week 8's own content, loaded by the week shell; shows the topic picked in the shell's panel. */
@Component({
  selector: 'app-week-8-page',
  templateUrl: './week-8-page.component.html',
})
export class Week8PageComponent {
  protected readonly view = inject(SectionViewService);
}
