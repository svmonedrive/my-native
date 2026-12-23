import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageSectionDirective, SectionViewService } from '../../../../components/section-panel';
import { StudyLinksComponent } from '../../../../components/study-links';
import { countLabs } from '../../../../components/study-types';
import { topicRoute } from '../../../appsec-page/appsec-topics';
import { DOM_BASED_LABS } from '../../../appsec-page/topics/dom-based-topic/dom-based-content';
import { XSS_LABS } from '../../../appsec-page/topics/xss-topic/xss-content';
import { ANGULAR_DOC_LINKS, ANGULAR_PATTERNS, LAB_TABLE_COLUMNS, WEEK_1_GENERAL_LINKS } from './week-1-content';

/**
 * Week 1, XSS & DOM security: the plan's own part (goal, scope, the Angular mapping task). The topic material
 * itself lives in the library topics XSS and DOM-based, linked from here.
 */
@Component({
  imports: [PageSectionDirective, RouterLink, StudyLinksComponent],
  selector: 'app-week-1-page',
  templateUrl: './week-1-page.component.html',
})
export class Week1PageComponent {
  protected readonly view = inject(SectionViewService);
  protected readonly xssLabs = countLabs(XSS_LABS);
  protected readonly domLabs = countLabs(DOM_BASED_LABS);
  protected readonly generalLinks = WEEK_1_GENERAL_LINKS;
  protected readonly angularLinks = ANGULAR_DOC_LINKS;
  protected readonly patterns = ANGULAR_PATTERNS;
  protected readonly tableColumns = LAB_TABLE_COLUMNS;
  protected readonly topicRoute = topicRoute;
  /** Literal braces cannot be written in a template, even as entities: Angular would read an interpolation. */
  protected readonly curlyBraces = '{{ }}';
}
