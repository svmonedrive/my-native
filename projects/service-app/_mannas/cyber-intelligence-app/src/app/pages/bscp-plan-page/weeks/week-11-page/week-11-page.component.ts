import { Component, inject } from '@angular/core';
import { PageSectionDirective, SectionViewService } from '../../../../components/section-panel';

/** Week 11's own content, loaded by the week shell; shows all its topics in one scroll. */
@Component({
  imports: [PageSectionDirective],
  selector: 'app-week-11-page',
  templateUrl: './week-11-page.component.html',
})
export class Week11PageComponent {
  protected readonly view = inject(SectionViewService);
}
