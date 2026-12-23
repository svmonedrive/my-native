import { Component, input } from '@angular/core';
import { LabGroup } from '../study-types';

/** Numbered lab lists with an Apprentice / Practitioner pill. Use inside a `.study` block. */
@Component({
  selector: 'app-study-labs',
  templateUrl: './study-labs.component.html',
  host: { style: 'display: contents' },
})
export class StudyLabsComponent {
  readonly groups = input.required<LabGroup[]>();
}
