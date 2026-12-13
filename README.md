# Masjid Hamza website

Static site for Masjid Hamza (Tarteel ul Quran), Bradford. No build step: open `index.html`, or upload this folder to any static host.

- `index.html` – home: next-jamaat countdown, today's times, new building appeal, addresses
- `timetable.html` – month-by-month timetable (printable)
- `donate.html` – new building appeal and bank details
- `display.html` – full-screen times display for a TV or tablet inside the masjid
- `js/config.js` – settings: online donation link, announcement banner, Islamic date adjustment
- `jamaat.ics` – calendar of every jamaat with a 5-minute reminder; rebuild with `node tools/make-calendar.js` after changing times, and once a year
- `js/times.js` – all prayer times, transcribed from the printed timetables. Edit times here.

A `?` in `js/times.js` marks a time that couldn't be read from the printed sheet; the site shows a dash for it.

Add `?date=2027-06-15&time=14:30` to a page address to preview another day.
