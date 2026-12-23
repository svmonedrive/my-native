import { PageSection } from '../../components/section-panel';

export type TopicGroupId = 'server' | 'client' | 'advanced';

export interface AppsecTopic {
  id: string;
  title: string;
  icon: string;
  summary: string;
  /** The topic on PortSwigger Web Security Academy. */
  url: string;
  group: TopicGroupId;
  /** Chapters in the topic page's panel; a topic without material has only an overview. */
  sections: PageSection[];
  badge?: string;
}

export interface TopicGroup {
  id: TopicGroupId;
  title: string;
  accent: string;
  accent2: string;
}

const PS = 'https://portswigger.net/web-security/';
const OVERVIEW: PageSection[] = [{ id: 'overview', title: 'Overview' }];
const STUDY_SECTIONS: PageSection[] = [
  { id: 'overview', title: 'Overview' },
  { id: 'sources', title: 'Sources & links' },
  { id: 'labs', title: 'Labs checklist' },
];

/** Same three groups as PortSwigger's all-topics page (https://portswigger.net/web-security/all-topics). */
export const TOPIC_GROUPS: TopicGroup[] = [
  { id: 'server', title: 'Server-side topics', accent: 'var(--ci-violet)', accent2: 'var(--ci-pink)' },
  { id: 'client', title: 'Client-side topics', accent: 'var(--ci-cyan)', accent2: 'var(--ci-violet)' },
  { id: 'advanced', title: 'Advanced topics', accent: 'var(--ci-pink)', accent2: 'var(--ci-amber)' },
];

const topic = (
  group: TopicGroupId,
  id: string,
  icon: string,
  title: string,
  path: string,
  summary: string,
  extra: Partial<AppsecTopic> = {},
): AppsecTopic => ({ group, id, icon, title, url: PS + path, summary, sections: OVERVIEW, ...extra });

export const APPSEC_TOPICS: AppsecTopic[] = [
  topic('server', 'sql-injection', '💉', 'SQL injection', 'sql-injection', 'Interfering with the database queries an application makes.'),
  topic('server', 'authentication', '🔑', 'Authentication', 'authentication', 'Flaws in login, password reset and multi-factor authentication.'),
  topic('server', 'path-traversal', '📂', 'Path traversal', 'file-path-traversal', 'Reading files on the server through manipulated file paths.'),
  topic('server', 'command-injection', '💻', 'Command injection', 'os-command-injection', 'Running operating system commands on the server.'),
  topic('server', 'business-logic', '🧠', 'Business logic vulnerabilities', 'logic-flaws', "Abusing the application's own rules and workflows."),
  topic('server', 'information-disclosure', '🔎', 'Information disclosure', 'information-disclosure', 'Sensitive data the application leaks by mistake.'),
  topic('server', 'access-control', '🚪', 'Access control', 'access-control', 'Reaching data or functions you should not, including IDOR.'),
  topic('server', 'file-upload', '📤', 'File upload vulnerabilities', 'file-upload', 'Uploading files the server should have rejected, up to web shells.'),
  topic('server', 'race-conditions', '⏱️', 'Race conditions', 'race-conditions', 'Exploiting requests that the server handles at the same time.'),
  topic('server', 'ssrf', '☁️', 'Server-side request forgery (SSRF)', 'ssrf', 'Making the server send requests to places you choose.'),
  topic('server', 'xxe', '📄', 'XXE injection', 'xxe', 'Abusing XML parsers to read files or reach internal systems.'),
  topic('server', 'nosql-injection', '🍃', 'NoSQL injection', 'nosql-injection', 'Injection into NoSQL database queries and operators.'),
  topic('server', 'api-testing', '🔌', 'API testing', 'api-testing', 'Finding and exploiting hidden API endpoints and parameters.'),
  topic('server', 'web-cache-deception', '🎭', 'Web cache deception', 'web-cache-deception', "Tricking a cache into storing another user's private responses."),

  topic('client', 'xss', '⚡', 'Cross-site scripting (XSS)', 'cross-site-scripting', "Running your JavaScript in another user's browser.", { sections: STUDY_SECTIONS }),
  topic('client', 'csrf', '🎯', 'Cross-site request forgery (CSRF)', 'csrf', "Making a logged-in user's browser perform actions they did not intend."),
  topic('client', 'cors', '🌐', 'Cross-origin resource sharing (CORS)', 'cors', 'Misconfigured cross-origin policies that expose data to other sites.'),
  topic('client', 'clickjacking', '🖱️', 'Clickjacking', 'clickjacking', "Tricking users into clicking hidden parts of another site."),
  topic('client', 'dom-based', '🧩', 'DOM-based vulnerabilities', 'dom-based', 'Client-side code moving attacker-controlled data from a source to a dangerous sink.', { sections: STUDY_SECTIONS }),
  topic('client', 'websockets', '🔁', 'WebSockets', 'websockets', 'Attacking WebSocket messages and handshakes.'),

  topic('advanced', 'deserialization', '🧬', 'Insecure deserialization', 'deserialization', 'Turning serialized objects into code execution or logic abuse.'),
  topic('advanced', 'mcp', '🤖', 'MCP server vulnerabilities', 'mcp', 'Attacking Model Context Protocol servers that give AI agents their tools.', { badge: 'New' }),
  topic('advanced', 'llm-attacks', '💬', 'Web LLM attacks', 'llm-attacks', 'Abusing large language models built into web applications.', { badge: 'New labs' }),
  topic('advanced', 'graphql', '🕸️', 'GraphQL API vulnerabilities', 'graphql', 'Introspection, hidden fields and access flaws in GraphQL APIs.'),
  topic('advanced', 'ssti', '🧪', 'Server-side template injection', 'server-side-template-injection', 'Injecting template code that runs on the server.'),
  topic('advanced', 'web-cache-poisoning', '☣️', 'Web cache poisoning', 'web-cache-poisoning', 'Getting a cache to serve harmful responses to other users.'),
  topic('advanced', 'host-header', '🏷️', 'HTTP Host header attacks', 'host-header', 'Abusing trust in the Host header, for example password-reset poisoning.'),
  topic('advanced', 'request-smuggling', '📦', 'HTTP request smuggling', 'request-smuggling', 'Desyncing front-end and back-end servers on where requests end.'),
  topic('advanced', 'oauth', '🔐', 'OAuth authentication', 'oauth', 'Flaws in OAuth flows: redirect URIs, codes and tokens.'),
  topic('advanced', 'jwt', '🎟️', 'JWT attacks', 'jwt', 'Forging or tampering with JSON Web Tokens.'),
  topic('advanced', 'prototype-pollution', '🧫', 'Prototype pollution', 'prototype-pollution', 'Injecting properties into JavaScript object prototypes.'),
  topic('advanced', 'essential-skills', '🛠️', 'Essential skills', 'essential-skills', 'Burp Suite workflow and techniques used across all topics.'),
];

export const findTopic = (id: string): AppsecTopic | undefined => APPSEC_TOPICS.find((t) => t.id === id);
export const findTopicGroup = (id: TopicGroupId): TopicGroup | undefined => TOPIC_GROUPS.find((g) => g.id === id);
export const topicRoute = (id: string): string => `/appsec-page/${id}-page`;
