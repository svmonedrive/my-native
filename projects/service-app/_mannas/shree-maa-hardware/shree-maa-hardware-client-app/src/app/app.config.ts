import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { I18nService, provideFirebase, provideI18n, provideTheme } from 'a-common-lib';

import { APP_MESSAGES } from './app.i18n';
import { firebaseConfig } from './firebase.config';
import { routes } from './app.routes';
import { AppUpdateService } from './services/app-update';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideFirebase(firebaseConfig),
    provideI18n(APP_MESSAGES),
    // Always Bengali (no language switch). Set in memory only: I18nService.setLang would also save it to the
    // my-native.lang key that the other apps on the site share.
    provideAppInitializer(() => {
      const i18n = inject(I18nService);
      i18n.lang.set('bn');
      i18n.apply();
    }),
    // No palette given: reuses the palette of the club the user came from.
    provideTheme(),
    // PWA: installable + opens offline from the home screen. Production builds only.
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
    // Reloads into a newly deployed version as soon as no picked items would be lost.
    provideAppInitializer(() => {
      inject(AppUpdateService);
    }),
  ],
};
