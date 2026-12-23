export type Accent = 'cyan' | 'violet' | 'pink' | 'amber';

export interface StudyPlan {
  id: string;
  title: string;
  topicId: string;
  summary: string;
  facts: string[];
  route: string;
}

export interface SecurityTopic {
  id: string;
  icon: string;
  name: string;
  summary: string;
  accent: Accent;
  /** The topic's own page (its library), once it has one. */
  route?: string;
  linkText?: string;
}

export const HOME_CATCHPHRASES = [
  'Trust nothing. Verify everything.',
  'Assume breach.',
  'Shift left. Stay left.',
  'Least privilege, always.',
  'Every input is a door.',
  'Logs never lie.',
  'Patch today, not tomorrow.',
  'Think like an attacker.',
];

export const SECURITY_TOPICS: SecurityTopic[] = [
  { id: 'appsec', icon: '🕸️', name: 'Application Security', accent: 'cyan', route: '/appsec-page', linkText: '32 topics →',
    summary: 'Web and API vulnerabilities, secure code, OWASP Top 10.' },
  { id: 'devsecops', icon: '♾️', name: 'DevSecOps', accent: 'violet',
    summary: 'CI/CD security, SAST and DAST, secrets, supply chain, IaC scanning.' },
  { id: 'cloud', icon: '☁️', name: 'Cloud Security', accent: 'pink',
    summary: 'AWS, Azure and GCP, IAM, misconfigurations, containers and Kubernetes.' },
  { id: 'network', icon: '🌐', name: 'Network Security', accent: 'amber',
    summary: 'Protocols, firewalls, IDS/IPS, segmentation, VPNs.' },
  { id: 'identity', icon: '🪪', name: 'Identity & Access', accent: 'cyan',
    summary: 'Authentication, OAuth and OIDC, SSO, MFA, zero trust.' },
  { id: 'crypto', icon: '🔐', name: 'Cryptography', accent: 'violet',
    summary: 'Hashing, encryption, TLS, PKI and key management.' },
  { id: 'threat-intel', icon: '🕵️', name: 'Threat Intelligence', accent: 'pink',
    summary: 'Threat actors, MITRE ATT&CK, IOCs, OSINT, malware trends.' },
  { id: 'offensive', icon: '🗡️', name: 'Offensive Security', accent: 'amber',
    summary: 'Penetration testing, red teaming, exploitation.' },
  { id: 'defensive', icon: '🚨', name: 'Defense & Incident Response', accent: 'cyan',
    summary: 'SOC, SIEM, detection engineering, incident response, forensics.' },
  { id: 'grc', icon: '📜', name: 'Governance, Risk & Compliance', accent: 'violet',
    summary: 'Risk, policies, ISO 27001, PCI DSS, audits.' },
];

export const STUDY_PLANS: StudyPlan[] = [
  {
    id: 'bscp',
    title: '12-Week BSCP Execution Plan',
    topicId: 'appsec',
    summary: 'From Angular / UI developer to Burp Suite Certified Practitioner with PortSwigger Web Security Academy.',
    facts: ['12 weeks', '3 phases', '4h exam'],
    route: '/bscp-plan-page',
  },
];
