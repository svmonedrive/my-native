export interface StudyLink {
  title: string;
  url: string;
  note?: string;
}

export interface LinkGroup {
  title: string;
  links: StudyLink[];
}

export type LabLevel = 'Apprentice' | 'Practitioner';

export interface Lab {
  title: string;
  level: LabLevel;
}

export interface LabGroup {
  title: string;
  labs: Lab[];
}

export interface AngularPattern {
  pattern: string;
  result: string;
  blocked: boolean;
}

export const WEEK_1_LINKS: LinkGroup[] = [
  {
    title: 'PortSwigger Web Security Academy (main source, free)',
    links: [
      { title: 'XSS topic home: theory + list of labs', url: 'https://portswigger.net/web-security/cross-site-scripting' },
      { title: 'Reflected XSS', url: 'https://portswigger.net/web-security/cross-site-scripting/reflected' },
      { title: 'Stored XSS', url: 'https://portswigger.net/web-security/cross-site-scripting/stored' },
      { title: 'DOM-based XSS', url: 'https://portswigger.net/web-security/cross-site-scripting/dom-based' },
      { title: 'XSS contexts', url: 'https://portswigger.net/web-security/cross-site-scripting/contexts', note: 'HTML, attributes, JS strings, template literals' },
      { title: 'Client-side template injection', url: 'https://portswigger.net/web-security/cross-site-scripting/contexts/client-side-template-injection', note: 'AngularJS sandbox escapes' },
      { title: 'Content Security Policy', url: 'https://portswigger.net/web-security/cross-site-scripting/content-security-policy' },
      { title: 'Dangling markup injection', url: 'https://portswigger.net/web-security/cross-site-scripting/dangling-markup' },
      { title: 'DOM-based vulnerabilities', url: 'https://portswigger.net/web-security/dom-based', note: 'sources and sinks, web messages, DOM clobbering' },
      { title: 'XSS Cheat Sheet', url: 'https://portswigger.net/web-security/cross-site-scripting/cheat-sheet', note: 'payloads by tag, event and browser' },
      { title: 'All labs, filterable by level', url: 'https://portswigger.net/web-security/all-labs' },
      { title: 'Learning paths', url: 'https://portswigger.net/web-security/learning-paths', note: 'the topics in a sensible order' },
      { title: 'DOM Invader', url: 'https://portswigger.net/burp/documentation/desktop/tools/dom-invader', note: "Burp's built-in browser tool for finding DOM XSS" },
    ],
  },
  {
    title: 'Angular docs (for the mapping)',
    links: [
      { title: 'Angular security guide', url: 'https://angular.dev/best-practices/security', note: 'sanitization, security contexts, bypass APIs, Trusted Types, XSRF' },
      { title: 'DomSanitizer API reference', url: 'https://angular.dev/api/platform-browser/DomSanitizer' },
      { title: 'Trusted Types (MDN)', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Trusted_Types_API' },
    ],
  },
  {
    title: 'OWASP (defensive view, free)',
    links: [
      { title: 'XSS Prevention Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html' },
      { title: 'DOM-based XSS Prevention Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/DOM_based_XSS_Prevention_Cheat_Sheet.html' },
    ],
  },
];

/** Lab names as remembered, not checked: compare with PortSwigger's all-labs page. Expert labs left out on purpose. */
export const WEEK_1_LABS: LabGroup[] = [
  {
    title: 'Cross-site scripting',
    labs: [
      { level: 'Apprentice', title: 'Reflected XSS into HTML context with nothing encoded' },
      { level: 'Apprentice', title: 'Stored XSS into HTML context with nothing encoded' },
      { level: 'Apprentice', title: 'DOM XSS in document.write sink using source location.search' },
      { level: 'Apprentice', title: 'DOM XSS in innerHTML sink using source location.search' },
      { level: 'Apprentice', title: 'DOM XSS in jQuery anchor href attribute sink using location.search source' },
      { level: 'Apprentice', title: 'DOM XSS in jQuery selector sink using a hashchange event' },
      { level: 'Apprentice', title: 'Reflected XSS into attribute with angle brackets HTML-encoded' },
      { level: 'Apprentice', title: 'Stored XSS into anchor href attribute with double quotes HTML-encoded' },
      { level: 'Apprentice', title: 'Reflected XSS into a JavaScript string with angle brackets HTML encoded' },
      { level: 'Practitioner', title: 'DOM XSS in document.write sink using source location.search inside a select element' },
      { level: 'Practitioner', title: 'DOM XSS in AngularJS expression with angle brackets and double quotes HTML-encoded' },
      { level: 'Practitioner', title: 'Reflected DOM XSS' },
      { level: 'Practitioner', title: 'Stored DOM XSS' },
      { level: 'Practitioner', title: 'Reflected XSS into HTML context with most tags and attributes blocked' },
      { level: 'Practitioner', title: 'Reflected XSS into HTML context with all tags blocked except custom ones' },
      { level: 'Practitioner', title: 'Reflected XSS with some SVG markup allowed' },
      { level: 'Practitioner', title: 'Reflected XSS in canonical link tag' },
      { level: 'Practitioner', title: 'Reflected XSS into a JavaScript string with single quote and backslash escaped' },
      { level: 'Practitioner', title: 'Reflected XSS into a JavaScript string with angle brackets and double quotes HTML-encoded and single quotes escaped' },
      { level: 'Practitioner', title: 'Stored XSS into onclick event with angle brackets and double quotes HTML-encoded and single quotes and backslash escaped' },
      { level: 'Practitioner', title: 'Reflected XSS into a template literal with angle brackets, single, double quotes, backslash and backticks Unicode-escaped' },
      { level: 'Practitioner', title: 'Exploiting cross-site scripting to steal cookies' },
      { level: 'Practitioner', title: 'Exploiting cross-site scripting to capture passwords' },
      { level: 'Practitioner', title: 'Exploiting XSS to bypass CSRF defenses' },
    ],
  },
  {
    title: 'DOM-based vulnerabilities',
    labs: [
      { level: 'Practitioner', title: 'DOM XSS using web messages' },
      { level: 'Practitioner', title: 'DOM XSS using web messages and a JavaScript URL' },
      { level: 'Practitioner', title: 'DOM XSS using web messages and JSON.parse' },
      { level: 'Practitioner', title: 'DOM-based open redirection' },
      { level: 'Practitioner', title: 'DOM-based cookie manipulation' },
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
