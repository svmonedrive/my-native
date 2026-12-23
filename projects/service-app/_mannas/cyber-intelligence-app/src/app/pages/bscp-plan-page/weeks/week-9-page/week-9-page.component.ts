import { Component, inject } from '@angular/core';
import { PageSectionDirective, SectionViewService } from '../../../../components/section-panel';

/** Week 9's own content, loaded by the week shell; shows all its topics in one scroll. */
@Component({
  imports: [PageSectionDirective],
  selector: 'app-week-9-page',
  templateUrl: './week-9-page.component.html',
})
export class Week9PageComponent {
  protected readonly view = inject(SectionViewService);
}
