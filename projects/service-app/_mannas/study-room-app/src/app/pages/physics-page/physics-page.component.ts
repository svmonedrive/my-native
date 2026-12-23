import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from 'a-common-lib';

@Component({
  selector: 'app-physics-page',
  imports: [RouterLink, TranslatePipe],
  host: { class: 'page' },
  templateUrl: './physics-page.component.html',
  styleUrl: './physics-page.component.scss',
})
export class PhysicsPageComponent {}
