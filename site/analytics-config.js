// Set to the owner-controlled GoatCounter account name (not a password).
// Empty means disabled: no statistics are sent to a guessed destination.
// In the site's Settings > Data collection, disable Sessions to count every hit.
export const COUNTER_SITE='pc98ish';
export const ADMIN_ANALYTICS_URL=COUNTER_SITE?'https://'+COUNTER_SITE+'.goatcounter.com/':'https://www.goatcounter.com/';
