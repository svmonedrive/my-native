import { LabGroup, LinkGroup } from '../../../../components/study-types';

/** Written from memory and not checked: if a link has moved, search for its title. */
export const XSS_LINKS: LinkGroup[] = [
  {
    title: 'PortSwigger Web Security Academy',
    links: [
      { title: 'XSS topic home: theory + list of labs', url: 'https://portswigger.net/web-security/cross-site-scripting' },
      { title: 'Reflected XSS', url: 'https://portswigger.net/web-security/cross-site-scripting/reflected' },
      { title: 'Stored XSS', url: 'https://portswigger.net/web-security/cross-site-scripting/stored' },
      { title: 'DOM-based XSS', url: 'https://portswigger.net/web-security/cross-site-scripting/dom-based' },
      { title: 'XSS contexts', url: 'https://portswigger.net/web-security/cross-site-scripting/contexts', note: 'HTML, attributes, JS strings, template literals' },
      { title: 'Client-side template injection', url: 'https://portswigger.net/web-security/cross-site-scripting/contexts/client-side-template-injection', note: 'AngularJS sandbox escapes' },
      { title: 'Content Security Policy', url: 'https://portswigger.net/web-security/cross-site-scripting/content-security-policy' },
      { title: 'Dangling markup injection', url: 'https://portswigger.net/web-security/cross-site-scripting/dangling-markup' },
      { title: 'XSS Cheat Sheet', url: 'https://portswigger.net/web-security/cross-site-scripting/cheat-sheet', note: 'payloads by tag, event and browser' },
    ],
  },
  {
    title: 'OWASP (defensive view)',
    links: [
      { title: 'XSS Prevention Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html' },
    ],
  },
];

/** Lab names as remembered, not checked: compare with PortSwigger's all-labs page. Expert labs left out. */
export const XSS_LABS: LabGroup[] = [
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
];
