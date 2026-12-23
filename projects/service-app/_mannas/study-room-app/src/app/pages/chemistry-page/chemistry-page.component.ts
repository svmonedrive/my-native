import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from 'a-common-lib';

@Component({
  selector: 'app-chemistry-page',
  imports: [RouterLink, TranslatePipe],
  host: { class: 'page' },
  templateUrl: './chemistry-page.component.html',
  styleUrl: './chemistry-page.component.scss',
})
export class ChemistryPageComponent {}
