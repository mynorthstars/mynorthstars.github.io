/** Homepage search validation. */

/** A travel date is valid when empty or not before today (YYYY-MM-DD). */
export function isPastTravelDate(date: string, minDate: string): boolean {
  return Boolean(date && minDate && date < minDate);
}
