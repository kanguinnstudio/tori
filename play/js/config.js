/* The switches. SYNC and COUNTS stay off until Aziz's steps in docs/web/AZIZ.md are done and he says yes. */
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), q = local ? localStorage.getItem('tori-test-server') : null;
export const VERSION = 'web 1.0';
/** Tori's own server and its public key (the same ones the app ships, data/Cloud.kt). On localhost the tests point it at a pretend one */
export const SERVER = q || 'https://gqrucnpkggnazavxgsrc.supabase.co', KEY = 'sb_publishable_iXzXmSfTHb73iUC1pgz1wg_1TH9LM2u';
export const SYNC = !!q, COUNTS = !!q;
