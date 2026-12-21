import { describe, expect, it } from 'vitest';

import { isPastTravelDate } from './search';

describe('isPastTravelDate', () => {
  const today = '2026-12-21';
  it('rejects dates before today', () => {
    expect(isPastTravelDate('2020-01-01', today)).toBe(true);
    expect(isPastTravelDate('2026-12-20', today)).toBe(true);
  });
  it('accepts today, future dates and an empty date', () => {
    expect(isPastTravelDate(today, today)).toBe(false);
    expect(isPastTravelDate('2027-01-01', today)).toBe(false);
    expect(isPastTravelDate('', today)).toBe(false);
  });
  it('does nothing without a minimum date', () => {
    expect(isPastTravelDate('2020-01-01', '')).toBe(false);
  });
});
