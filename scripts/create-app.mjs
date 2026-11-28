// Creates a new host app or service app and registers it everywhere it needs to be.
//
//   npm run create:host:app    -- [name] ["Display Name"]      e.g.  npm run create:host:app -- digha "Digha"
//   npm run create:service:app -- [name] ["Display Name"]      e.g.  npm run create:service:app -- jobs "Jobs"
//   Without a name the script asks for it (and the display name) interactively.
//
// Host app (clone of kakdwip-app, port 72xx):
//   projects/host-app/<name>-app/  (PWA, theme, i18n, landing page, service catalog)
//   angular.json, package.json (start:host:<name> / start:service:<name> + `start`), tsconfig.json references.
// Service app (clone of trendhub-app, port 62xx):
//   projects/service-app/<name>-app/
//   with login-page / home-page / provideFirebase (fill in firebase.config.ts), like matrimony-app,
//   angular.json, package.json, tsconfig.json, SERVICE_APPS + messages in a-common-lib,
//   and the service is excluded from every host's service-worker navigation.
//
// Private service groups (service apps only), e.g. `--group=_mannas` or `--group=_mannas/shree-maa-hardware`:
//   npm run create:service:app -- khata-book "Khata Book" --group=_mannas
//   The app goes to projects/service-app/<group>/<name>-app, takes the next free port of the group's range
//   (see GROUPS below) and is added to the group's start script (e.g. `npm run start:mannas`) instead of the global
//   `start`. It is NOT added to the shared a-common-lib: its title text lives in the app (app.i18n.ts) and the group's
//   host lists it (service list + card in the host's app.content.ts).
//   Without the flag the script asks for the group (Enter = none).
//
// Nothing is overwritten: the script stops if the app already exists.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const p = (...parts) => join(root, ...parts);

const TEMPLATES = {
  host: { dir: 'host-app', template: 'kakdwip', portBase: 7200 },
  service: { dir: 'service-app', template: 'trendhub', portBase: 6200 },
};

/**
 * Private service groups, keyed by the first folder below projects/service-app.
 *   hostContent: the group's host file listing its services and cards (has the create-app:* markers)
 *   portBase:    host runs on portBase, services on portBase + 1, + 2, ...
 *   startScript: package.json script that starts the group's host and all its services
 *   hostScript:  package.json script of the group's host
 */
const GROUPS = {
  _mannas: { hostContent: 'projects/host-app/_mannas-one-app/src/app/app.content.ts', portBase: 9200, startScript: 'start:mannas', hostScript: 'start:host:mannas-one' },
};

// ---------- args ----------
const rawArgs = process.argv.slice(2);
const flags = Object.fromEntries(
  rawArgs.filter((a) => a.startsWith('--')).map((a) => {
    const [key, ...value] = a.slice(2).split('=');
    return [key, value.join('=')];
  }),
);
const [kind, nameArg, displayArg] = rawArgs.filter((a) => !a.startsWith('--'));
if (!TEMPLATES[kind]) {
  console.error('Usage: node scripts/create-app.mjs <host|service> [name] ["Display Name"] [--group=<_group[/subfolder]>]');
  process.exit(1);
}
const { dir, template, portBase } = TEMPLATES[kind];

/** Group folder below projects/service-app, e.g. `_mannas` or `_mannas/shree-maa-hardware` ('' = none). */
let groupPath = (flags.group ?? '').replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
const groupOf = (path) => GROUPS[path.split('/')[0]];
function groupProblem(path) {
  if (!path) return null;
  if (kind !== 'service') return 'Groups only exist for service apps.';
  if (!groupOf(path)) return `Unknown group "${path.split('/')[0]}". Known groups: ${Object.keys(GROUPS).join(', ')} (add new ones to GROUPS in this script).`;
  return null;
}
{
  const problem = groupProblem(groupPath);
  if (problem) {
    console.error(`\n✖ ${problem}`);
    process.exit(1);
  }
}
const templateProject = `${template}-app`;
const angularJson = JSON.parse(readFileSync(p('angular.json'), 'utf8'));

const toSlug = (raw) => raw.trim().toLowerCase().replace(/-app$/, '');
const titleCase = (s) => s.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');

/** Returns a message when `raw` cannot be used as the name of a new app, otherwise null. */
function nameProblem(raw) {
  const candidate = toSlug(raw);
  if (!candidate) return 'The name cannot be empty.';
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(candidate)) {
    return `"${raw.trim()}" is not valid. Use lowercase letters, digits and dashes, starting with a letter (e.g. "digha" or "new-town").`;
  }
  if (angularJson.projects[`${candidate}-app`]) return `An app called "${candidate}-app" already exists in angular.json.`;
  const where = `projects/${dir}/${groupPath ? `${groupPath}/` : ''}${candidate}-app`;
  if (existsSync(p(where))) return `${where} already exists.`;
  return null;
}

let slug;
let display = displayArg;

if (nameArg !== undefined && nameArg !== '') {
  const problem = nameProblem(nameArg);
  if (problem) fail(problem);
  slug = toSlug(nameArg);
} else {
  // No name on the command line: ask for it on the next line.
  if (!process.stdin.isTTY) fail(`No app name given. Run: npm run create:${kind}:app -- <name> ["Display Name"]`);
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  rl.on('close', () => {
    if (!slug) {
      console.error('\nCancelled, nothing was created.');
      process.exit(1);
    }
  });
  const kindLabel = kind === 'host' ? 'host (club)' : 'service';
  console.log(`Creating a new ${kindLabel} app. Press Ctrl+C to cancel.`);
  if (kind === 'service' && flags.group === undefined) {
    while (true) {
      const answer = (await rl.question(`Group folder for a private service (${Object.keys(GROUPS).join(', ')}; press Enter for none):
> `)).trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
      const problem = groupProblem(answer);
      if (!problem) {
        groupPath = answer;
        break;
      }
      console.error(`  ✖ ${problem}`);
    }
  }
  for (let attempt = 0; !slug; attempt++) {
    const answer = await rl.question(`Enter the ${kindLabel} app name (e.g. ${kind === 'host' ? 'digha' : 'jobs'}):
> `);
    const problem = nameProblem(answer);
    if (problem) console.error(`  ✖ ${problem}`);
    else slug = toSlug(answer);
  }
  if (display === undefined) {
    const suggestion = titleCase(slug);
    const answer = (await rl.question(`Display name [${suggestion}] (press Enter to accept):
> `)).trim();
    display = answer || suggestion;
  }
  rl.close();
}
display ??= titleCase(slug);
const project = `${slug}-app`;
const group = groupPath ? groupOf(groupPath) : undefined;
const appRoot = `projects/${dir}/${groupPath ? `${groupPath}/` : ''}${project}`;

function fail(message) {
  console.error(`\n✖ ${message}`);
  process.exit(1);
}

// ---------- helpers ----------
const eolOf = (text) => (text.includes('\r\n') ? '\r\n' : '\n');
const writeLike = (file, text, original) => writeFileSync(file, original && eolOf(original) === '\r\n' ? text.replace(/\r?\n/g, '\r\n') : text);

function editText(file, fn) {
  const original = readFileSync(file, 'utf8');
  const next = fn(original.replace(/\r\n/g, '\n'));
  if (next !== original.replace(/\r\n/g, '\n')) writeLike(file, next, original);
}

function walk(directory) {
  return readdirSync(directory).flatMap((entry) => {
    const full = join(directory, entry);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const TEXT_FILE = /\.(ts|html|scss|json|webmanifest)$/;
const upperId = slug.toUpperCase().replace(/-/g, '_');
const quote = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

/** Replaces the template app's name in every spelling used in its files. */
function rename(text) {
  return text
    .replaceAll(`${template[0].toUpperCase()}${template.slice(1)}App`, display)
    .replaceAll(template.toUpperCase(), upperId)
    .replaceAll(`${template[0].toUpperCase()}${template.slice(1)}`, quote(display))
    .replaceAll(template, slug);
}

/** Next free port in the 62xx / 72xx series (looks at package.json and at the library's service list). */
function nextPort() {
  const portBase = group ? group.portBase : TEMPLATES[kind].portBase; // groups: host on portBase, services above it
  const pkg = readFileSync(p('package.json'), 'utf8');
  const lib = readFileSync(p('projects/a-common-lib/src/lib/service-catalog/service-catalog.ts'), 'utf8');
  const used = [...pkg.matchAll(/--port (\d+)/g), ...lib.matchAll(/devPort: (\d+)/g)]
    .map((m) => Number(m[1]))
    .filter((n) => n > portBase && n < portBase + 100);
  return used.length ? Math.max(...used) + 1 : portBase + 1;
}

/** A deterministic colour scheme per club name, so every new host looks different. */
function palette() {
  let hash = 0;
  for (const ch of slug) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const hue = hash % 360;
  const hex = (h, s, l) => {
    h = ((h % 360) + 360) % 360;
    s /= 100;
    l /= 100;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => {
      const k = (n + h / 30) % 12;
      return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
        .toString(16)
        .padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
  };
  return {
    light: { primary: hex(hue, 65, 30), onPrimary: '#ffffff', secondary: hex(hue + 45, 60, 36), accent: hex(hue + 180, 80, 38) },
    dark: { primary: hex(hue, 65, 62), onPrimary: hex(hue, 60, 9), secondary: hex(hue + 45, 70, 66), accent: hex(hue + 180, 90, 62) },
  };
}

// ---------- 1. copy + rename the template app ----------
cpSync(p(`projects/${TEMPLATES[kind].dir}/${templateProject}`), p(appRoot), { recursive: true });
for (const file of walk(p(appRoot))) {
  if (TEXT_FILE.test(file)) editText(file, rename);
}
if (groupPath) {
  // The app sits deeper than its template: tsconfig.json of the workspace is further up.
  const extra = '../'.repeat(groupPath.split('/').length);
  for (const name of ['tsconfig.app.json', 'tsconfig.spec.json']) {
    editText(p(appRoot, name), (t) => t.replace('"../../../tsconfig.json"', `"${extra}../../../tsconfig.json"`));
  }
}

if (kind === 'host') {
  const app = p(appRoot, 'src/app');

  // theme
  const colors = palette();
  const line = (c) => `{ primary: '${c.primary}', onPrimary: '${c.onPrimary}', secondary: '${c.secondary}', accent: '${c.accent}' }`;
  writeFileSync(
    join(app, 'app.theme.ts'),
    `import type { ThemePalette } from 'a-common-lib';\n\n/** ${display} club colours. Change them here only; nothing else in the workspace knows about this club's palette. */\nexport const ${upperId}_THEME: ThemePalette = {\n  light: ${line(colors.light)},\n  dark: ${line(colors.dark)},\n};\n`,
  );

  // texts: Bengali/Hindi club names were replaced by the Latin name; address and map are placeholders to fill in
  editText(join(app, 'app.i18n.ts'), (t) =>
    t
      .replaceAll('কাকদ্বীপ', quote(display))
      .replaceAll('काकद्वीप', quote(display))
      .replace(/\/\*\* .*? \*\//, `/** All ${display} page texts. TODO: the Bengali/Hindi club name and address below are placeholders. */`)
      .replace(
        /('location\.address': \{)[\s\S]*?\n  \},/,
        `$1\n    en: '${quote(display)}, India',\n    bn: '${quote(display)}, ভারত',\n    hi: '${quote(display)}, भारत',\n  },`,
      ),
  );
  editText(join(app, 'app.content.ts'), (t) =>
    t
      .replace(/\/\*\* Club house position[^\n]*\n/, '/** PLACEHOLDER map position (Kolkata). Set the real latitude/longitude of the club house. */\n')
      .replace(/lat: [\d.]+, lng: [\d.]+/, 'lat: 22.5726, lng: 88.3639'),
  );

  // manifest + title
  editText(p(appRoot, 'public/manifest.webmanifest'), (t) => t);
}

// Service apps start with the same auth set-up as matrimony-app: login-page, home-page (guarded),
// provideFirebase() and routes that always lead to home-page (the guard sends guests to login-page).
if (kind === 'service') {
  const app = p(appRoot, 'src/app');
  const put = (relative, content) => {
    const file = join(app, relative);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  };

  put(
    'firebase.config.ts',
    `import { FirebaseOptions } from 'firebase/app';

// TODO: paste this app's own Firebase web config (Firebase console → Project settings → Your apps → Web app).
// It is public by design; access is protected by Firebase security rules.
export const firebaseConfig: FirebaseOptions = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};
`,
  );

  put(
    'app.routes.ts',
    `import { Routes } from '@angular/router';
import { authGuard } from 'a-common-lib';
import { HomePageComponent } from './pages/home-page';
import { LoginPageComponent } from './pages/login-page';

export const routes: Routes = [
  { path: 'login-page', component: LoginPageComponent },
  { path: 'home-page', component: HomePageComponent, canActivate: [authGuard()] },
  { path: '', pathMatch: 'full', redirectTo: 'home-page' },
  { path: '**', redirectTo: 'home-page' },
];
`,
  );

  editText(join(app, 'app.config.ts'), (t) =>
    t
      .replace("import { provideI18n, provideTheme } from 'a-common-lib';", "import { provideFirebase, provideI18n, provideTheme } from 'a-common-lib';")
      .replace("import { routes } from './app.routes';", "import { firebaseConfig } from './firebase.config';\nimport { routes } from './app.routes';")
      .replace('    provideRouter(routes),\n', '    provideRouter(routes),\n    provideFirebase(firebaseConfig),\n'),
  );

  put(
    'pages/login-page/login-page.component.ts',
    `import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { LoginComponent } from 'a-common-lib';

@Component({
  selector: 'app-login-page',
  imports: [LoginComponent],
  templateUrl: './login-page.component.html',
  styleUrl: './login-page.component.scss',
})
export class LoginPageComponent {
  private readonly router = inject(Router);

  protected onSignedIn() {
    this.router.navigate(['/home-page']);
  }
}
`,
  );
  put('pages/login-page/login-page.component.html', '<lib-login (signedIn)="onSignedIn()" />\n');
  put('pages/login-page/login-page.component.scss', ':host { display: block; padding: 1rem; }\n');
  put('pages/login-page/index.ts', "export * from './login-page.component';\n");

  put(
    'pages/home-page/home-page.component.ts',
    `import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'a-common-lib';

@Component({
  selector: 'app-home-page',
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
})
export class HomePageComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected async logout() {
    await this.auth.signOut();
    this.router.navigate(['/login-page']);
  }
}
`,
  );
  put(
    'pages/home-page/home-page.component.html',
    `<h2>Home</h2>
<p>Welcome, {{ auth.user()?.displayName ?? auth.user()?.email }}</p>
<button type="button" (click)="logout()">Sign out</button>
`,
  );
  put('pages/home-page/home-page.component.scss', ':host { display: block; padding: 1rem; }\n');
  put('pages/home-page/index.ts', "export * from './home-page.component';\n");
}

// ---------- 2. angular.json ----------
{
  const templateEntry = angularJson.projects[templateProject];
  const entry = JSON.parse(
    JSON.stringify(templateEntry)
      .replaceAll(templateProject, project)
      .replaceAll(`projects/${dir}/${project}`, appRoot), // adds the group folder, if any
  );
  angularJson.projects[project] = entry;
  const original = readFileSync(p('angular.json'), 'utf8');
  writeLike(p('angular.json'), JSON.stringify(angularJson, null, 2) + '\n', original);
}

// ---------- 3. package.json ----------
const port = nextPort();
{
  const original = readFileSync(p('package.json'), 'utf8');
  const pkg = JSON.parse(original);
  const prefix = `start:${kind}:`;
  const groupScripts = Object.values(GROUPS).map((g) => g.startScript);
  const isStart = (k) => /^start:(service|host):/.test(k);
  const entries = Object.entries(pkg.scripts).filter(([k]) => k !== 'start' && !groupScripts.includes(k));
  const commandOf = Object.fromEntries(entries);
  // A start script belongs to a group when its port is in the group's range (portBase ... portBase + 99).
  const groupOfScript = (k) => {
    const n = Number(/--port (\d+)/.exec(commandOf[k] ?? '')?.[1]);
    return Object.values(GROUPS).find((g) => n >= g.portBase && n < g.portBase + 100);
  };
  const isGlobalStart = (k) => isStart(k) && !groupOfScript(k);

  // new script goes after the last one of its kind (else after the last start:* script, else at the end);
  // a group's service goes after the last script of its group (else after the group's host script)
  let at;
  if (group) {
    at = entries.map(([k]) => isStart(k) && groupOfScript(k) === group).lastIndexOf(true);
    if (at < 0) at = entries.findIndex(([k]) => k === group.hostScript);
  } else {
    at = entries.map(([k]) => isGlobalStart(k) && k.startsWith(prefix)).lastIndexOf(true);
    if (at < 0) at = entries.map(([k]) => isGlobalStart(k)).lastIndexOf(true);
  }
  if (at < 0) at = entries.length - 1;
  const newKey = `${prefix}${slug}`;
  entries.splice(at + 1, 0, [newKey, `ng serve ${project} --port ${port}`]);
  commandOf[newKey] = entries[at + 1][1];

  const concurrentlyOf = (keys) =>
    `concurrently -k -n ${keys.map((k) => k.split(':').slice(2).join(':')).join(',')} ${keys.map((k) => `"npm:${k}"`).join(' ')}`;
  // `start` runs every global start:service:* and start:host:* script together; each group has its own start script
  const startKeys = entries.map(([k]) => k).filter(isGlobalStart);
  const lastStart = startKeys.at(-1);
  const scripts = {};
  for (const [k, v] of entries) {
    scripts[k] = v;
    if (k === lastStart) {
      scripts['start'] = concurrentlyOf(startKeys);
      for (const g of Object.values(GROUPS)) {
        // the group's host first, then its services
        const keys = entries.map(([key]) => key).filter((key) => isStart(key) && groupOfScript(key) === g);
        keys.sort((a, b) => Number(b === g.hostScript) - Number(a === g.hostScript));
        if (keys.length) scripts[g.startScript] = concurrentlyOf(keys);
      }
    }
  }
  pkg.scripts = scripts;
  writeLike(p('package.json'), JSON.stringify(pkg, null, 2) + '\n', original);
}

// ---------- 4. tsconfig.json references ----------
editText(p('tsconfig.json'), (t) => {
  const add = [`./${appRoot}/tsconfig.app.json`, `./${appRoot}/tsconfig.spec.json`].map((f) => `    { "path": "${f}" }`).join(',\n');
  return t.replace(/\}\s*\n\s*\]\s*\n\}\s*$/, `},\n${add}\n  ]\n}\n`);
});

// ---------- 5. service apps: register in the library + every host (or, for a group, only in the group's host) ----------
if (kind === 'service' && group) {
  // The group's host lists the service and shows a card for it.
  editText(p(group.hostContent), (t) =>
    t
      .replace('  // create-app:services', `  { path: '${slug}', devPort: ${port} },\n  // create-app:services`)
      .replace(
        '  // create-app:cards',
        `  '${slug}': {\n    title: '${quote(display)}',\n    tag: '',\n    icon: '🧩',\n    accent: '#0ea5e9',\n    description: 'Placeholder service app.',\n  },\n  // create-app:cards`,
      ),
  );
  // The service's own title text (not in the shared library).
  const appDir = p(appRoot, 'src/app');
  writeFileSync(
    join(appDir, 'app.i18n.ts'),
    `import type { MessageBundle } from 'a-common-lib';\n\n/** This app's own texts (the shared library only holds texts every app needs). */\nexport const APP_MESSAGES: MessageBundle = {\n  'service.${slug}.name': { en: '${quote(display)}', bn: '${quote(display)}', hi: '${quote(display)}' },\n};\n`,
  );
  editText(join(appDir, 'app.config.ts'), (t) =>
    t
      .replace("import { firebaseConfig } from './firebase.config';", "import { APP_MESSAGES } from './app.i18n';\nimport { firebaseConfig } from './firebase.config';")
      .replace(/    \/\/ Service-specific texts go into[^\n]*\n    provideI18n\(\),/, '    provideI18n(APP_MESSAGES),'),
  );
}

if (kind === 'service' && !group) {
  editText(p('projects/a-common-lib/src/lib/service-catalog/service-catalog.ts'), (t) => {
    const lines = t.split('\n');
    const last = lines.map((l) => /^\s*\{ path: '/.test(l)).lastIndexOf(true);
    lines.splice(last + 1, 0, `  { path: '${slug}', devPort: ${port} },`);
    return lines.join('\n');
  });

  editText(p('projects/a-common-lib/src/lib/i18n/common-messages.ts'), (t) => {
    const lines = t.split('\n');
    const last = lines.map((l) => /^\s*'service\./.test(l)).lastIndexOf(true);
    const name = quote(display);
    lines.splice(
      last + 1,
      0,
      `  'service.${slug}.name': { en: '${name}', bn: '${name}', hi: '${name}' },`,
      `  'service.${slug}.description': { en: 'Placeholder service app.', bn: 'প্লেসহোল্ডার পরিষেবা অ্যাপ।', hi: 'प्लेसहोल्डर सेवा ऐप।' },`,
    );
    return lines.join('\n');
  });

  // Hosts' service workers must not answer navigations to the service's folder with the host's index.html.
  // (A group's private service is only built under its own host, which has no service worker, so nothing to do.)
  for (const file of group ? [] : walk(p('projects/host-app')).filter((f) => f.endsWith('ngsw-config.json'))) {
    editText(file, (t) => {
      if (t.includes(`"!/${slug}/**"`)) return t;
      const matches = [...t.matchAll(/"!\/[\w-]+\/\*\*"/g)];
      const lastMatch = matches.at(-1);
      if (!lastMatch) return t;
      const at = lastMatch.index + lastMatch[0].length;
      return `${t.slice(0, at)},\n    "!/${slug}/**"${t.slice(at)}`;
    });
  }
}

// ---------- done ----------
console.log(`\n✔ Created ${kind} app "${project}" in ${appRoot}`);
console.log(`  port ${port}  →  npm run start:${kind}:${slug}   (also included in ${group ? `npm run ${group.startScript}` : "npm start"})`);
if (kind === 'host') {
  console.log('\nNext steps for the host:');
  console.log(`  - texts:   ${appRoot}/src/app/app.i18n.ts   (Bengali/Hindi club name + address are placeholders)`);
  console.log(`  - content: ${appRoot}/src/app/app.content.ts (events, map position, contact email, hero video)`);
  console.log(`  - theme:   ${appRoot}/src/app/app.theme.ts   (colours were generated from the name)`);
  console.log(`  - icons:   ${appRoot}/public/icons/*.png      (replace with the club's logo)`);
  console.log(`  - hide a service for this club: add exclude: ['<service>'] in src/app/app-catalog.ts`);
} else {
  console.log('\nNext steps for the service:');
  console.log(`  - texts:  service name/description in projects/a-common-lib/src/lib/i18n/common-messages.ts (all 3 languages)`);
  console.log(`  - build:  ${appRoot}/src/app/  (the page already uses the shared header, theme and language switch)`);
}
