/**
 * Readable (non-httpOnly) marker that says "this browser has a login".
 * It carries no secret — the real session cookie stays httpOnly. Public pages
 * are cached for everyone; only browsers with this marker ask /api/viewer who
 * they are, so anonymous visitors never trigger a server call or DB query.
 */
export const AUTH_HINT_COOKIE = "malki_auth";
export const AUTH_HINT_MAX_AGE = 30 * 24 * 60 * 60;
