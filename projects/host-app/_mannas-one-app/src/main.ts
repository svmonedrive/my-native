import { bootstrapApplication } from '@angular/platform-browser';
import { provideI18n } from 'a-common-lib';
import { App } from './app/app';

bootstrapApplication(App, { providers: [provideI18n()] }).catch((err) => console.error(err));
