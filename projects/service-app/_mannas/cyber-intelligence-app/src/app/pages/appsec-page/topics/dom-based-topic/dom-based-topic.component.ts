import { Component, inject } from '@angular/core';
import { SectionViewService } from '../../../../components/section-panel';
import { StudyLabsComponent } from '../../../../components/study-labs';
import { StudyLinksComponent } from '../../../../components/study-links';
import { countLabs } from '../../../../components/study-types';
import { DOM_BASED_LABS, DOM_BASED_LINKS } from './dom-based-content';

/** Library topic: DOM-based vulnerabilities. Loaded by the topic shell; shows the chapter picked in its panel. */
@Component({
  imports: [StudyLabsComponent, StudyLinksComponent],
  selector: 'app-dom-based-topic',
  templateUrl: './dom-based-topic.component.html',
})
export class DomBasedTopicComponent {
  protected readonly view = inject(SectionViewService);
  protected readonly links = DOM_BASED_LINKS;
  protected readonly labs = DOM_BASED_LABS;
  protected readonly labCount = countLabs(DOM_BASED_LABS);
}
