export const LAUNCH = Date.parse('2026-12-31T00:00:00+05:30');
export const FIRST_YEAR = 2026;

// India has no seasonal clock changes. All pages and writes use the same civil date.
export function season(now) {
  const date = new Date(now + 330 * 60 * 1000);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  const today = month === 12 && day === 31;
  const january = month === 1;
  const active = now >= LAUNCH && (today || january);
  return {
    year: Math.max(FIRST_YEAR, today ? year : year - 1),
    januaryYear: Math.max(FIRST_YEAR + 1, january ? year : year + 1),
    nextYear: Math.max(FIRST_YEAR, today ? year + 1 : year),
    active,
    followUp: active && january,
  };
}
