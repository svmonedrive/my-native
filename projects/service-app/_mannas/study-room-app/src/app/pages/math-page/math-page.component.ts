import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from 'a-common-lib';

@Component({
  selector: 'app-math-page',
  imports: [RouterLink, TranslatePipe],
  host: { class: 'page' },
  templateUrl: './math-page.component.html',
  styleUrl: './math-page.component.scss',
})
export class MathPageComponent {}
