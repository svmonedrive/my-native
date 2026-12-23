import { Component, inject } from '@angular/core';
import { SectionViewService } from '../../../../components/section-panel';

/** Week 9's own content, loaded by the week shell; shows the topic picked in the shell's panel. */
@Component({
  selector: 'app-week-9-page',
  templateUrl: './week-9-page.component.html',
})
export class Week9PageComponent {
  protected readonly view = inject(SectionViewService);
}
