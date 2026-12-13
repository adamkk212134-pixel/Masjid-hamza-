/* Builds jamaat.ics: a calendar of every jamaat with a 5-minute reminder.
 * Run from the repo root:  node tools/make-calendar.js
 * Re-run it whenever times in js/times.js change, and once a year to extend the dates. */
const fs = require('fs');
const path = require('path');
const T = require('../js/times.js');

const MONTHS_AHEAD = 13;
const REMIND_MINUTES = 5;
const now = new Date();
const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + MONTHS_AHEAD + 1, 0));
const pad = n => String(n).padStart(2, '0');
const PRAYERS = [['fajr', 'Fajr'], ['zohar', 'Zohar'], ['asr', 'Asr'], ['maghrib', 'Maghrib'], ['isha', 'Isha']];

const out = [
  'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Masjid Hamza Bradford//Jamaat Times//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
  'X-WR-CALNAME:Masjid Hamza Jamaat', 'X-WR-TIMEZONE:Europe/London', 'REFRESH-INTERVAL;VALUE=DURATION:P1D', 'X-PUBLISHED-TTL:P1D',
  'BEGIN:VTIMEZONE', 'TZID:Europe/London',
  'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0000', 'TZOFFSETTO:+0100', 'TZNAME:BST', 'DTSTART:19700329T010000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0000', 'TZNAME:GMT', 'DTSTART:19701025T020000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
  'END:VTIMEZONE'
];
let count = 0;
for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
  const y = d.getUTCFullYear(), m = d.getUTCMonth(), day = d.getUTCDate();
  const x = T.getDay(y, m, day);
  if (!x) continue;
  const ymd = y + pad(m + 1) + pad(day);
  for (const [key, label] of PRAYERS) {
    const jumma = key === 'zohar' && x.isFriday;
    const at = jumma ? x.jumma : x.jamaat[key];
    const name = jumma ? "Jumu'ah" : label;
    const t = min => ymd + 'T' + pad(Math.floor(min / 60)) + pad(min % 60) + '00';
    out.push('BEGIN:VEVENT', 'UID:' + ymd + '-' + key + '@masjid-hamza-bradford', 'DTSTAMP:' + ymd + 'T000000Z',
      'DTSTART;TZID=Europe/London:' + t(at), 'DTEND;TZID=Europe/London:' + t(at + 15),
      'SUMMARY:' + name + ' jamaat ' + T.fmt(at, true), 'LOCATION:Masjid Hamza\\, 42 Woodview Terrace\\, Bradford BD8 7AH', 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + name + ' jamaat in ' + REMIND_MINUTES + ' minutes at Masjid Hamza', 'TRIGGER:-PT' + REMIND_MINUTES + 'M', 'END:VALARM',
      'END:VEVENT');
    count++;
  }
}
out.push('END:VCALENDAR');
fs.writeFileSync(path.join(__dirname, '..', 'jamaat.ics'), out.join('\r\n') + '\r\n');
console.log('Wrote jamaat.ics with ' + count + ' jamaats, ' + start.toISOString().slice(0, 10) + ' to ' + end.toISOString().slice(0, 10));
