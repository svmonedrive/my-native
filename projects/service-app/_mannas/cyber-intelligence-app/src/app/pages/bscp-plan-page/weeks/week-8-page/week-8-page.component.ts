import { Component, inject } from '@angular/core';
import { PageSectionDirective, SectionViewService } from '../../../../components/section-panel';

/** Week 8's own content, loaded by the week shell; shows all its topics in one scroll. */
@Component({
  imports: [PageSectionDirective],
  selector: 'app-week-8-page',
  templateUrl: './week-8-page.component.html',
})
export class Week8PageComponent {
  protected readonly view = inject(SectionViewService);
}
