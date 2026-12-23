import { Component, inject } from '@angular/core';
import { PageSectionDirective, SectionViewService } from '../../../../components/section-panel';

/** Week 3's own content, loaded by the week shell; shows all its topics in one scroll. */
@Component({
  imports: [PageSectionDirective],
  selector: 'app-week-3-page',
  templateUrl: './week-3-page.component.html',
})
export class Week3PageComponent {
  protected readonly view = inject(SectionViewService);
}
