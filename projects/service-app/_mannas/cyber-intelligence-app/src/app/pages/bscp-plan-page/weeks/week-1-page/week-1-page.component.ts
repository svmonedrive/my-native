import { Component, inject } from '@angular/core';
import { WeekViewService } from '../week-view.service';
import { ANGULAR_PATTERNS, LAB_TABLE_COLUMNS, WEEK_1_LABS, WEEK_1_LINKS } from './week-1-content';

/** Week 1, XSS & DOM security: loaded by the week shell; shows the topic picked in the shell's panel. */
@Component({
  selector: 'app-week-1-page',
  templateUrl: './week-1-page.component.html',
})
export class Week1PageComponent {
  protected readonly view = inject(WeekViewService);
  protected readonly linkGroups = WEEK_1_LINKS;
  protected readonly labGroups = WEEK_1_LABS;
  protected readonly labCount = WEEK_1_LABS.reduce((sum, group) => sum + group.labs.length, 0);
  protected readonly patterns = ANGULAR_PATTERNS;
  protected readonly tableColumns = LAB_TABLE_COLUMNS;
  /** Literal braces cannot be written in a template, even as entities: Angular would read an interpolation. */
  protected readonly curlyBraces = '{{ }}';
}
