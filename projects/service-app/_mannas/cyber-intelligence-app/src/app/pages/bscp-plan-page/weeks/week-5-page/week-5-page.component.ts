import { Component, inject } from '@angular/core';
import { PageSectionDirective, SectionViewService } from '../../../../components/section-panel';

/** Week 5's own content, loaded by the week shell; shows all its topics in one scroll. */
@Component({
  imports: [PageSectionDirective],
  selector: 'app-week-5-page',
  templateUrl: './week-5-page.component.html',
})
export class Week5PageComponent {
  protected readonly view = inject(SectionViewService);
}
