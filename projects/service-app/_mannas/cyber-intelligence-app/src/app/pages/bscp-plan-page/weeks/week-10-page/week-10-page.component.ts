import { Component, inject } from '@angular/core';
import { PageSectionDirective, SectionViewService } from '../../../../components/section-panel';

/** Week 10's own content, loaded by the week shell; shows all its topics in one scroll. */
@Component({
  imports: [PageSectionDirective],
  selector: 'app-week-10-page',
  templateUrl: './week-10-page.component.html',
})
export class Week10PageComponent {
  protected readonly view = inject(SectionViewService);
}
