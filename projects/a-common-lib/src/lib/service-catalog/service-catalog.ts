import { isDevMode } from '@angular/core';

export interface ServiceApp {
  /** URL segment in production, e.g. `trendhub` -> `<base href>/trendhub/`. */
  path: string;
  /** Port used by `ng serve` in development. */
  devPort: number;
  /** Private service: shown (and built) only for the host with this slug, e.g. `mannas-one`. Omit for services shared by every host. */
  host?: string;
}

/**
 * A service app resolved for a host. Name and description are i18n keys
 * (`service.<path>.name` / `service.<path>.description`), translated in the template with the `t` pipe.
 */
export interface ResolvedServiceApp extends ServiceApp {
  nameKey: string;
  descriptionKey: string;
  url: string;
}

/** Per-host (tenant) tweaks. Every shared service is shown unless excluded. */
export interface HostCatalogConfig {
  /** This host's slug (e.g. `mannas-one`); lets it show the private services that belong to it. */
  host?: string;
  /** Set to false to show only this host's own private services and none of the shared ones. Default: true. */
  includeShared?: boolean;
  /** `path` of services this host must NOT show. */
  exclude?: readonly string[];
}

/** Single source of truth for all service apps. Add new services here (and their texts in common messages). */
export const SERVICE_APPS: readonly ServiceApp[] = [
  { path: 'trendhub', devPort: 6201 },
  { path: 'matrimony', devPort: 6202 },
  { path: 'landhub', devPort: 6203 },
  { path: 'doctors', devPort: 6204 },
  { path: 'shree-maa-hardware-client', devPort: 9201, host: 'mannas-one' },
  { path: 'shree-maa-hardware-manager', devPort: 9202, host: 'mannas-one' },
  { path: 'shree-maa-hardware-admin', devPort: 9203, host: 'mannas-one' },
  { path: 'khata-book', devPort: 9204, host: 'mannas-one' },
];

/** Dev: each app runs on its own port. Production: served under <base href>/<path>/ (relative, so it works on any host path). */
export function serviceAppUrl(app: ServiceApp): string {
  return isDevMode() ? `http://localhost:${app.devPort}/` : `${app.path}/`;
}

/** All services minus the host's exclusions, with links and translation keys resolved. */
export function resolveServiceApps(config: HostCatalogConfig = {}): ResolvedServiceApp[] {
  const { exclude = [], host, includeShared = true } = config;
  return SERVICE_APPS.filter((app) => (app.host ? app.host === host : includeShared) && !exclude.includes(app.path)).map((app) => ({
    ...app,
    nameKey: `service.${app.path}.name`,
    descriptionKey: `service.${app.path}.description`,
    url: serviceAppUrl(app),
  }));
}
