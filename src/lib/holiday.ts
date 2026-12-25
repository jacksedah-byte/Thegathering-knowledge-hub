/**
 * The festive logos (circular and horizontal holiday artwork), shown until the end of 1 January 2027
 * (Nairobi). After that the normal logo comes back by itself; nothing needs to be changed.
 */
export const HOLIDAY_LOGO_UNTIL = Date.parse("2027-01-02T00:00:00+03:00");

/** The holiday version of a built-in logo file while the season is on, else the file itself. */
export function holidayLogo(path: string, now: number = Date.now()) {
  if (now >= HOLIDAY_LOGO_UNTIL) return path;
  return path.replace(/(logo-(?:horizontal-white-green|horizontal-navy|circle-navy|circle-white-green))\.(svg|png)$/, "$1-holiday.$2");
}
