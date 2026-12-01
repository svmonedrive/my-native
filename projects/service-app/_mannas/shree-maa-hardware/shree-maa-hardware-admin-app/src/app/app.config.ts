import { provideHttpClient } from '@angular/common/http';
import { registerLocaleData } from '@angular/common';
import localeEnIn from '@angular/common/locales/en-IN';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideConfirmDialog, provideFirebase, provideI18n, provideTheme } from 'a-common-lib';

import { APP_MESSAGES } from './app.i18n';
import { firebaseConfig } from './firebase.config';
import { routes } from './app.routes';

// Indian digit grouping for amounts: 10,00,000.00 (the number pipe follows LOCALE_ID).
registerLocaleData(localeEnIn);

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: LOCALE_ID, useValue: 'en-IN' },
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(),
    provideFirebase(firebaseConfig),
    provideI18n(APP_MESSAGES),
    // No palette given: reuses the palette of the club the user came from.
    provideTheme(),
    // Confirmation dialogs get this app's dialog panel class (resizable, rounded, move cursor on the header).
    provideConfirmDialog({ panelClass: 'app-dialog-panel' }),
  ],
};
