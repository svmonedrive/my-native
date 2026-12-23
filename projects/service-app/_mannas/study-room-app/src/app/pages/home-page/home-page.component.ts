import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from 'a-common-lib';

interface Subject {
  id: string;
  path: string;
  icon: string;
  accent: string;
}

const SUBJECTS: readonly Subject[] = [
  { id: 'physics', path: '/physics-page', icon: '⚛️', accent: '#2563eb' },
  { id: 'chemistry', path: '/chemistry-page', icon: '🧪', accent: '#d97706' },
  { id: 'math', path: '/math-page', icon: '➗', accent: '#7c3aed' },
  { id: 'biology', path: '/biology-page', icon: '🧬', accent: '#16a34a' },
];

@Component({
  selector: 'app-home-page',
  imports: [RouterLink, TranslatePipe],
  host: { class: 'page' },
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
})
export class HomePageComponent {
  protected readonly subjects = SUBJECTS;
}
