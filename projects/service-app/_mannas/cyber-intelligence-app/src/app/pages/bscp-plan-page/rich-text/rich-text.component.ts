import { Component, input } from '@angular/core';
import { TextPart } from '../bscp-plan';

/** Plan text with its `code` parts shown as inline code. */
@Component({
  selector: 'app-rich-text',
  templateUrl: './rich-text.component.html',
})
export class RichTextComponent {
  readonly parts = input.required<TextPart[]>();
}
