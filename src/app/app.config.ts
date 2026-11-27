import { registerLocaleData } from '@angular/common';
import localeEnIN from '@angular/common/locales/en-IN';
import { ApplicationConfig, LOCALE_ID, provideZoneChangeDetection } from '@angular/core';

// en-IN gives lakh/crore digit grouping for INR amounts.
registerLocaleData(localeEnIN);

export const appConfig: ApplicationConfig = {
  providers: [provideZoneChangeDetection({ eventCoalescing: true }), { provide: LOCALE_ID, useValue: 'en-IN' }],
};
