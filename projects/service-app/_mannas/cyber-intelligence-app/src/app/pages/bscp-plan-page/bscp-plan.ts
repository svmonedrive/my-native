export interface TextPart {
  text: string;
  code: boolean;
}

export interface PlanWeek {
  week: number;
  icon: string;
  title: string;
  detail: TextPart[];
}

export interface PlanPhase {
  number: number;
  title: string;
  weeks: string;
  goal: string;
  motto: string;
  items: PlanWeek[];
}

/** `like this` in a plan text = code; splitting on the backticks gives text and code in turn. */
const parts = (text: string): TextPart[] =>
  text
    .split('`')
    .map((part, i) => ({ text: part, code: i % 2 === 1 }))
    .filter((part) => part.text);

const week = (number: number, icon: string, title: string, detail: string): PlanWeek => ({
  week: number,
  icon,
  title,
  detail: parts(detail),
});

/** Short lines for the hero's typing terminal; keep each under ~34 characters so it fits a phone on one line. */
export const PLAN_CATCHPHRASES = [
  'Break it before they do.',
  'Every input is a door.',
  'Trust nothing. Verify everything.',
  'Think like an attacker.',
  'Build like a defender.',
  'From pixels to payloads.',
  '12 weeks. 3 phases. 1 badge.',
];

export const PLAN_CLOSING = 'You built the screens. Now break the systems.';

export const PLAN_TARGET = 'Senior Angular / UI Developer pivoting to Application Security (AppSec)';
export const PLAN_CADENCE = '1.5–2 hours on weekdays & 4 hours on weekends via PortSwigger Web Security Academy';

export const PLAN_PHASES: PlanPhase[] = [
  {
    number: 1,
    title: 'Client-Side & Authentication Flaws',
    weeks: 'Weeks 1–4',
    goal: 'Leverage your frontend background first to build momentum quickly.',
    motto: 'Your browser was always the battlefield.',
    items: [
      week(1, '⚡', 'Cross-Site Scripting (XSS) & DOM Security',
        'Complete all Apprentice and Practitioner XSS labs. Map every finding back to how Angular\'s `DomSanitizer` and `innerHTML` prevent or expose these flaws.'),
      week(2, '🌐', 'Cross-Origin Resource Sharing (CORS) & CSRF',
        'Practice exploiting misconfigured CORS headers and token-less state changes. Compare this against Angular\'s `HttpClient` XSRF protection.'),
      week(3, '🔑', 'JWT Attacks & Session Management',
        'Complete all JSON Web Token labs (algorithm confusion, weak signing keys, `jwk`/`jku` header injection), critical for modern single-page banking apps.'),
      week(4, '🔐', 'OAuth 2.0 & Authentication Logic',
        'Practice OAuth redirect-URI manipulation, authorization code interception, and multi-factor authentication bypasses.'),
    ],
  },
  {
    number: 2,
    title: 'Server-Side & API Exploitation',
    weeks: 'Weeks 5–8',
    goal: 'Build backend exploitation skills so you can audit full-stack banking systems.',
    motto: 'Go past the API, straight into the server.',
    items: [
      week(5, '💉', 'SQL Injection & NoSQL Injection',
        'Master UNION-based, blind boolean, and time-based extraction techniques.'),
      week(6, '☁️', 'Server-Side Request Forgery (SSRF) & XXE',
        'Learn to pivot from web APIs into internal cloud metadata endpoints (AWS/Azure) and internal microservices.'),
      week(7, '📂', 'Path Traversal, OS Command Injection & File Uploads',
        'Practice escaping web roots and bypassing MIME-type/extension filters.'),
      week(8, '🧬', 'Insecure Deserialization & Server-Side Template Injection (SSTI)',
        'Complete Practitioner labs on Java, Node.js, and Python serialization gadgets.'),
    ],
  },
  {
    number: 3,
    title: 'Advanced Attacks & Exam Simulation',
    weeks: 'Weeks 9–12',
    goal: 'Master complex desync/business logic flaws and simulate real exam pressure.',
    motto: 'Chain it. Escalate it. Certify it.',
    items: [
      week(9, '📦', 'Web Cache Poisoning & HTTP Request Smuggling',
        'Complete Practitioner labs on desync attacks and unkeyed headers.'),
      week(10, '🧠', 'Business Logic Vulnerabilities & API Testing',
        'Practice race conditions, price/parameter tampering, and broken object-level authorization (BOLA/IDOR).'),
      week(11, '⏱️', 'Timed Mock Exams',
        'Solve Mystery Lab challenges in random order without reading hints, aiming to compromise two full chains (User → Admin → Server file read) under 4 hours.'),
      week(12, '🎓', 'Sit for the BSCP Exam',
        'Book your 4-hour proctored exam via PortSwigger Certification (ensure Burp Suite Professional is configured with essential extensions like Autorize and JWT Editor).'),
    ],
  },
];

export const PLAN_PARALLEL = {
  title: 'Parallel On-the-Job Action',
  weeks: 'Weeks 1–12',
  detail: parts(
    'Audit your current Angular codebase for `bypassSecurityTrustHtml`, implement strict Content Security Policy (CSP) headers, and add Snyk or Semgrep scanning to your CI pipeline so you can list concrete AppSec ownership on your resume.',
  ),
};

export const PLAN_WEEK_COUNT = PLAN_PHASES.reduce((sum, phase) => sum + phase.items.length, 0);

export interface PlanWeekEntry {
  phase: PlanPhase;
  item: PlanWeek;
}

export const findPlanWeek = (week: number): PlanWeekEntry | undefined => {
  for (const phase of PLAN_PHASES) {
    const item = phase.items.find((i) => i.week === week);
    if (item) return { phase, item };
  }
  return undefined;
};

export const planWeekRoute = (week: number): string => `/bscp-plan-page/week-${week}-page`;

/** Library topics (ids of APPSEC_TOPICS in pages/appsec-page) each week covers; weeks 11-12 are exam practice. */
export const PLAN_WEEK_TOPICS: Record<number, string[]> = {
  1: ['xss', 'dom-based'],
  2: ['cors', 'csrf'],
  3: ['jwt'],
  4: ['oauth', 'authentication'],
  5: ['sql-injection', 'nosql-injection'],
  6: ['ssrf', 'xxe'],
  7: ['path-traversal', 'command-injection', 'file-upload'],
  8: ['deserialization', 'ssti'],
  9: ['web-cache-poisoning', 'request-smuggling'],
  10: ['business-logic', 'api-testing', 'race-conditions', 'access-control'],
  11: [],
  12: [],
};

export const planWeeksOfTopic = (topicId: string): number[] =>
  Object.entries(PLAN_WEEK_TOPICS)
    .filter(([, ids]) => ids.includes(topicId))
    .map(([week]) => Number(week));
