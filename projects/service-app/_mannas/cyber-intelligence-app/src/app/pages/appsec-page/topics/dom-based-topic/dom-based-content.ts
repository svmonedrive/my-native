import { LabGroup, LinkGroup } from '../../../../components/study-types';

/** Written from memory and not checked: if a link has moved, search for its title. */
export const DOM_BASED_LINKS: LinkGroup[] = [
  {
    title: 'PortSwigger Web Security Academy',
    links: [
      { title: 'DOM-based vulnerabilities', url: 'https://portswigger.net/web-security/dom-based', note: 'sources and sinks, web messages, DOM clobbering' },
      { title: 'DOM-based XSS', url: 'https://portswigger.net/web-security/cross-site-scripting/dom-based' },
      { title: 'DOM Invader', url: 'https://portswigger.net/burp/documentation/desktop/tools/dom-invader', note: "Burp's built-in browser tool for finding DOM XSS" },
    ],
  },
  {
    title: 'OWASP (defensive view)',
    links: [
      { title: 'DOM-based XSS Prevention Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/DOM_based_XSS_Prevention_Cheat_Sheet.html' },
    ],
  },
];

/** Lab names as remembered, not checked. The DOM clobbering labs are Expert and left out. */
export const DOM_BASED_LABS: LabGroup[] = [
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
