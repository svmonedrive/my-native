import { Component, inject } from '@angular/core';
import { PageSectionDirective, SectionViewService } from '../../../../components/section-panel';

/** Week 12's own content, loaded by the week shell; shows all its topics in one scroll. */
@Component({
  imports: [PageSectionDirective],
  selector: 'app-week-12-page',
  templateUrl: './week-12-page.component.html',
})
export class Week12PageComponent {
  protected readonly view = inject(SectionViewService);
}
