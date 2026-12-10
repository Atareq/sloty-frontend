/**
 * The one display locale for every date, time and number Sloty formats.
 *
 * Arabic words (weekdays, months, ص / م) with Latin digits (0-9), so dates,
 * times, money, phones and counts all use the same digits on every screen.
 * Never pass plain `'ar-EG'` (Arabic-Indic digits) to `Intl` or
 * `toLocaleString`; ESLint blocks it.
 */
export const APP_DISPLAY_LOCALE = 'ar-EG-u-nu-latn'
