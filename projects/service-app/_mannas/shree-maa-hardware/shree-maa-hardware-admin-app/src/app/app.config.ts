import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { provideFirebase, provideI18n, provideTheme } from 'a-common-lib';

import { APP_MESSAGES } from './app.i18n';
import { firebaseConfig } from './firebase.config';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(),
    provideFirebase(firebaseConfig),
    provideI18n(APP_MESSAGES),
    // No palette given: reuses the palette of the club the user came from.
    provideTheme(),
  ],
};
