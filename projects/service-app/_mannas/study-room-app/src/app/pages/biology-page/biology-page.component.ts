import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from 'a-common-lib';

@Component({
  selector: 'app-biology-page',
  imports: [RouterLink, TranslatePipe],
  host: { class: 'page' },
  templateUrl: './biology-page.component.html',
  styleUrl: './biology-page.component.scss',
})
export class BiologyPageComponent {}
