// Builds every host app and every service app into dist/pages, laid out for GitHub Pages:
//
//   dist/pages/<host>/                         -> host app
//   dist/pages/<host>/<service>/               -> service app (copy per host, matches the relative links in the host catalog)
//
// Apps are discovered from angular.json by folder (projects/host-app/*, projects/service-app/*),
// so a new host or service is picked up automatically.
//
// Env overrides:  PAGES_REPO=<repo name>  (default: parsed from `git remote origin`)

import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const outDir = join(root, 'dist', 'pages');
const tmpDir = join(root, 'dist', '.pages-build');

const run = (cmd) => execSync(cmd, { stdio: 'inherit', cwd: root });

function repoName() {
  if (process.env.PAGES_REPO) return process.env.PAGES_REPO;
  const url = execSync('git remote get-url origin', { cwd: root }).toString().trim();
  const match = url.match(/\/([^/]+?)(?:\.git)?$/);
  if (!match) throw new Error(`Cannot derive repo name from "${url}". Set PAGES_REPO.`);
  return match[1];
}

const angularJson = JSON.parse(readFileSync(join(root, 'angular.json'), 'utf8'));
const byKind = (kind) =>
  Object.entries(angularJson.projects)
    .filter(([, p]) => p.root.replace(/\\/g, '/').startsWith(`projects/${kind}/`))
    .map(([name]) => name);

const hosts = byKind('host-app');
const services = byKind('service-app');

/** Folders below projects/ for a project, e.g. ['service-app', '_mannas', 'khata-book-app']. */
const folderOf = (project) => angularJson.projects[project].root.replace(/\\/g, '/').split('/').slice(1);

/**
 * Services inside a `_<group>` folder (projects/service-app/_<group>/...) are private: they are built only for hosts
 * whose folder starts with `_<group>-` (e.g. _mannas -> _mannas-one-app), and such a host builds only its own group's services.
 * All other hosts build the shared services.
 */
function servicesFor(host) {
  const hostFolder = folderOf(host)[1];
  return services.filter((service) => {
    const group = folderOf(service)[1];
    return group.startsWith('_') ? hostFolder.startsWith(`${group}-`) : !hostFolder.startsWith('_');
  });
}
if (!hosts.length) throw new Error('No host apps found under projects/host-app.');

const slug = (name) => name.replace(/-app$/, '');
const repo = repoName();
const baseOf = (...segments) => `/${[repo, ...segments].join('/')}/`;

/**
 * Deep links / reloads (e.g. /<repo>/mannas-one/shree-maa-hardware-admin/stock-details): GitHub Pages has no SPA fallback,
 * it serves the site's root 404.html. That page finds the app whose base is the longest prefix of the path and redirects
 * to `<base>?__route=<rest of path + query>#hash`. The script below (injected into every app's index.html, runs before
 * Angular boots) turns it back into the real URL with history.replaceState, so the router sees the original route.
 */
const ROUTE_PARAM = '__route';
const restoreScript =
  `<script>(function(){var q=new URLSearchParams(location.search),r=q.get('${ROUTE_PARAM}');` +
  `if(r!==null){history.replaceState(null,'',location.pathname.replace(/\\/?$/,'/')+r.replace(/^\\//,'')+location.hash);}})();</script>`;

const appBases = [];

/** Production build into a temp dir, then copy the browser bundle to `target`. */
function build(project, baseHref, target) {
  rmSync(tmpDir, { recursive: true, force: true });
  run(
    `npx ng build ${project} --configuration production --base-href ${baseHref} --output-path "${tmpDir}"`,
  );
  const browser = join(tmpDir, 'browser');
  mkdirSync(target, { recursive: true });
  cpSync(existsSync(browser) ? browser : tmpDir, target, { recursive: true });

  const index = join(target, 'index.html');
  writeFileSync(index, readFileSync(index, 'utf8').replace('</head>', `${restoreScript}</head>`));
  appBases.push(baseHref);
}

function notFoundPage() {
  const bases = JSON.stringify([...appBases].sort((a, b) => b.length - a.length));
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>Redirecting…</title>
<script>(function(){
  var bases=${bases},l=window.location,p=l.pathname;
  for(var i=0;i<bases.length;i++){
    var b=bases[i];
    if(p.indexOf(b)===0||p+'/'===b){
      var rest=p.slice(b.length)+l.search;
      l.replace(b+(rest?'?${ROUTE_PARAM}='+encodeURIComponent(rest):'')+l.hash);
      return;
    }
  }
  document.addEventListener('DOMContentLoaded',function(){document.body.textContent='404 - page not found';});
})();</script>
</head><body></body></html>
`;
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

for (const host of hosts) {
  const hostSlug = slug(host);
  console.log(`\n=== Host: ${hostSlug} ===`);
  build(host, baseOf(hostSlug), join(outDir, hostSlug));
  for (const service of servicesFor(host)) {
    const serviceSlug = slug(service);
    console.log(`\n--- ${hostSlug} / ${serviceSlug} ---`);
    build(service, baseOf(hostSlug, serviceSlug), join(outDir, hostSlug, serviceSlug));
  }
}
rmSync(tmpDir, { recursive: true, force: true });

// Disable Jekyll processing on GitHub Pages.
writeFileSync(join(outDir, '.nojekyll'), '');
// SPA fallback for deep links / reloads (see notFoundPage).
writeFileSync(join(outDir, '404.html'), notFoundPage());

console.log(`\nPages build ready in dist/pages (site: /${repo}/). Hosts: ${hosts.map(slug).join(', ')}.`);
