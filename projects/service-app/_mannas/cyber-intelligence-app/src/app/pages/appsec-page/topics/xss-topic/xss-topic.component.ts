import { Component, inject } from '@angular/core';
import { PageSectionDirective, SectionViewService } from '../../../../components/section-panel';
import { StudyLabsComponent } from '../../../../components/study-labs';
import { StudyLinksComponent } from '../../../../components/study-links';
import { countLabs } from '../../../../components/study-types';
import { XSS_LABS, XSS_LINKS } from './xss-content';

/** Library topic: cross-site scripting. Loaded by the topic shell; shows all its chapters in one scroll. */
@Component({
  imports: [PageSectionDirective, StudyLabsComponent, StudyLinksComponent],
  selector: 'app-xss-topic',
  templateUrl: './xss-topic.component.html',
})
export class XssTopicComponent {
  protected readonly view = inject(SectionViewService);
  protected readonly links = XSS_LINKS;
  protected readonly labs = XSS_LABS;
  protected readonly labCount = countLabs(XSS_LABS);
}
