import { Component, input } from '@angular/core';
import { LinkGroup } from '../study-types';

/** Groups of outside study links, each opening in a new tab. Use inside a `.study` block. */
@Component({
  selector: 'app-study-links',
  templateUrl: './study-links.component.html',
  host: { style: 'display: contents' },
})
export class StudyLinksComponent {
  readonly groups = input.required<LinkGroup[]>();
}
