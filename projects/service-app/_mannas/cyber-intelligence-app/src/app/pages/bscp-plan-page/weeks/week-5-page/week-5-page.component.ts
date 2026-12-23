import { Component, inject } from '@angular/core';
import { SectionViewService } from '../../../../components/section-panel';

/** Week 5's own content, loaded by the week shell; shows the topic picked in the shell's panel. */
@Component({
  selector: 'app-week-5-page',
  templateUrl: './week-5-page.component.html',
})
export class Week5PageComponent {
  protected readonly view = inject(SectionViewService);
}
