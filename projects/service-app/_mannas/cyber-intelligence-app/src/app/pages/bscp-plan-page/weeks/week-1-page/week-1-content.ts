import { LinkGroup } from '../../../../components/study-types';

export interface AngularPattern {
  pattern: string;
  result: string;
  blocked: boolean;
}

/** Written from memory and not checked: if a link has moved, search for its title. */
export const WEEK_1_GENERAL_LINKS: LinkGroup[] = [
  {
    title: 'Where to practise',
    links: [
      { title: 'All labs, filterable by level', url: 'https://portswigger.net/web-security/all-labs' },
      { title: 'Learning paths', url: 'https://portswigger.net/web-security/learning-paths', note: 'the topics in a sensible order' },
    ],
  },
];

export const ANGULAR_DOC_LINKS: LinkGroup[] = [
  {
    title: 'Angular docs (for the mapping)',
    links: [
      { title: 'Angular security guide', url: 'https://angular.dev/best-practices/security', note: 'sanitization, security contexts, bypass APIs, Trusted Types, XSRF' },
      { title: 'DomSanitizer API reference', url: 'https://angular.dev/api/platform-browser/DomSanitizer' },
      { title: 'Trusted Types (MDN)', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Trusted_Types_API' },
    ],
  },
];

/** Reference rows for the mapping table: what each Angular pattern does with the test payload by default. */
export const ANGULAR_PATTERNS: AngularPattern[] = [
  { pattern: '{{ value }} interpolation', result: 'Escaped: shown as plain text', blocked: true },
  { pattern: '[innerHTML]="payload"', result: 'Sanitized: onerror / onload and <script> stripped', blocked: true },
  { pattern: '[href]="\'javascript:alert(1)\'"', result: 'Prefixed with unsafe: and never runs', blocked: true },
  { pattern: 'DomSanitizer.sanitize(SecurityContext.HTML, value)', result: 'Same cleaning as [innerHTML], done by hand', blocked: true },
  { pattern: 'bypassSecurityTrustHtml(payload)', result: 'Sanitizer switched off: the payload runs', blocked: false },
  { pattern: 'bypassSecurityTrustUrl(\'javascript:…\')', result: 'Runs when the link is clicked', blocked: false },
  { pattern: 'el.nativeElement.innerHTML = payload', result: 'Goes around Angular: the payload runs', blocked: false },
  { pattern: "Renderer2.setProperty(el, 'innerHTML', payload)", result: 'No sanitizing: the payload runs', blocked: false },
  { pattern: 'document.write / eval / new Function / setTimeout(string)', result: 'Plain browser sinks: the payload runs', blocked: false },
];

export const LAB_TABLE_COLUMNS = [
  'Lab',
  'Source (where the input comes from)',
  'Sink (where it ends up)',
  'Context',
  'Payload',
  'Blocked by Angular by default?',
  'Angular pattern that reopens the hole',
];
