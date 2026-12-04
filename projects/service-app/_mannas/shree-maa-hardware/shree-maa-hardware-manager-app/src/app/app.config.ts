import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { provideFirebase, provideI18n, provideTheme } from 'a-common-lib';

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
    // No palette given: reuses the palette of the club the user came from.
    provideTheme(),
    // PWA: installable on the phone / tablet home screen. Production builds only.
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
    // Reloads into a newly deployed version once no dialog is open and nothing typed would be lost.
    provideAppInitializer(() => {
      inject(AppUpdateService);
    }),
  ],
};
