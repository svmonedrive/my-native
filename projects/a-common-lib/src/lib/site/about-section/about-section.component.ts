import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslatePipe } from '../../i18n/translate.pipe';
import { RevealDirective } from '../reveal.directive';
import { SectionHeadingComponent } from '../section-heading/section-heading.component';

export interface AboutFact {
  /** Shown big, as is (numbers and years need no translation), e.g. `1925`, `500+`. */
  value?: string;
  /** Use instead of `value` for a word that needs translating, e.g. `Daily`. */
  valueKey?: string;
  labelKey: string;
}

/** About block: heading, paragraphs on the left, fact tiles on the right (stacked on phones). Give it `id="about"`. */
@Component({
  selector: 'lib-about-section',
  imports: [TranslatePipe, SectionHeadingComponent, RevealDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './about-section.component.html',
  styleUrl: './about-section.component.scss',
})
export class AboutSectionComponent {
  readonly titleKey = input.required<string>();
  readonly subtitleKey = input<string>();
  readonly paragraphKeys = input.required<readonly string[]>();
  readonly facts = input<readonly AboutFact[]>([]);
}
