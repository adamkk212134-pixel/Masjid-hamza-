/* Settings the masjid can change without touching the rest of the site. */
window.MASJID_CONFIG = {
  // Online donation link (for example a Stripe Payment Link, which offers Apple Pay,
  // Google Pay and cards). Leave empty until the masjid has one.
  donateUrl: '',

  // Short notice shown at the top of every page, e.g. 'Eid salah: 8:00 am and 9:30 am'.
  // Leave empty for no notice.
  announcement: '',

  // The Islamic date is calculated. Set to 1 or -1 if the local moon sighting
  // puts the masjid a day ahead of or behind it.
  hijriOffset: 0
};
