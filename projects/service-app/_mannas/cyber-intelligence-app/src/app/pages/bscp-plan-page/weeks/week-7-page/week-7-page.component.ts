import { Component, inject } from '@angular/core';
import { PageSectionDirective, SectionViewService } from '../../../../components/section-panel';

/** Week 7's own content, loaded by the week shell; shows all its topics in one scroll. */
@Component({
  imports: [PageSectionDirective],
  selector: 'app-week-7-page',
  templateUrl: './week-7-page.component.html',
})
export class Week7PageComponent {
  protected readonly view = inject(SectionViewService);
}
