/* Page behaviour: today's times + countdown (home), month table (timetable), copy buttons (donate). */
(function () {
  const T = window.MasjidTimes;
  const $ = function (id) { return document.getElementById(id); };
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const DOW_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const PRAYERS = [
    { key: 'fajr', name: 'Fajr', ar: 'فجر' },
    { key: 'zohar', name: 'Zohar', ar: 'ظهر' },
    { key: 'asr', name: 'Asr', ar: 'عصر' },
    { key: 'maghrib', name: 'Maghrib', ar: 'مغرب' },
    { key: 'isha', name: 'Isha', ar: 'عشاء' }
  ];

  // Current date/time in Bradford, whatever the visitor's own time zone.
  // (?date=2027-06-15&time=14:30 in the address bar previews another day.)
  function now() {
    const q = new URLSearchParams(location.search);
    if (q.get('date')) {
      const d = q.get('date').split('-').map(Number);
      const t = (q.get('time') || '12:00').split(':').map(Number);
      return { y: d[0], m: d[1] - 1, d: d[2], secs: t[0] * 3600 + t[1] * 60, frozen: true };
    }
    const parts = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(function (p) { parts[p.type] = +p.value; });
    return { y: parts.year, m: parts.month - 1, d: parts.day, secs: parts.hour * 3600 + parts.minute * 60 + parts.second };
  }
  function dow(y, m, d) { return new Date(Date.UTC(y, m, d)).getUTCDay(); }
  function nextDate(n) { const x = new Date(Date.UTC(n.y, n.m, n.d + 1)); return { y: x.getUTCFullYear(), m: x.getUTCMonth(), d: x.getUTCDate() }; }
  function pad(v) { return (v < 10 ? '0' : '') + v; }

  /* ---------------- home ---------------- */
  // Hijri date is calculated (Umm al-Qura); change hijriOffset in config.js if the
  // local moon sighting puts the masjid a day ahead of / behind it.
  const CFG = window.MASJID_CONFIG || {};
  const HIJRI_OFFSET = CFG.hijriOffset || 0;
  function hijri(n) {
    try {
      return new Intl.DateTimeFormat('en-GB-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
        .format(new Date(Date.UTC(n.y, n.m, n.d + HIJRI_OFFSET))).replace(/\s*(AH|BC|AD)$/, '') + ' AH';
    } catch (e) { return ''; }
  }

  function isRamadan(n) {
    try {
      return new Intl.DateTimeFormat('en-GB-u-ca-islamic-umalqura', { month: 'long', timeZone: 'UTC' })
        .format(new Date(Date.UTC(n.y, n.m, n.d + HIJRI_OFFSET))).indexOf('Ramadan') === 0;
    } catch (e) { return false; }
  }

  function renderHome() {
    const n = now();
    const day = T.getDay(n.y, n.m, n.d);
    $('today-date').textContent = DOW_LONG[dow(n.y, n.m, n.d)] + ' ' + n.d + ' ' + T.MONTH_NAMES[n.m] + ' ' + n.y;
    $('hijri-date').textContent = hijri(n);

    if (!day) {
      $('next-body').innerHTML = '';
      $('prayers').innerHTML = '<div class="notice"><b>' + T.MONTH_NAMES[n.m] + ' timetable coming soon.</b><br>This month\'s times haven\'t been added to the website yet. Please check the notice board at the masjid or call 01274 490806.</div>';
      document.querySelector('.slots-head').style.display = 'none';
      $('extras').innerHTML = '';
      return;
    }

    const list = PRAYERS.map(function (p) {
      const isJumma = p.key === 'zohar' && day.isFriday;
      return { key: p.key, ar: isJumma ? 'جمعة' : p.ar, name: isJumma ? 'Jumu\'ah' : p.name, at: isJumma ? day.jumma : day.jamaat[p.key], begins: day.begin[p.key] };
    });
    let next = list.find(function (p) { return p.at * 60 > n.secs; });
    let target, tomorrow = false;
    const t = nextDate(n), td = T.getDay(t.y, t.m, t.d);
    if (next) target = next.at * 60;
    else if (td) { next = { key: 'fajr', name: 'Fajr', at: td.jamaat.fajr }; target = 86400 + td.jamaat.fajr * 60; tomorrow = true; }

    const slot = function (cls, ar, name, begins, jamaat) {
      const tm = function (v) { if (v === null) return '—'; const f = T.fmt(v, true).split(' '); return f[0] + '<small>' + f[1] + '</small>'; };
      return '<article class="slot' + cls + '"><div class="slot-name"><span class="ar" lang="ar">' + ar + '</span><h3>' + name + '</h3></div>' +
        '<div class="slot-begins"><span class="lbl">Begins</span><b>' + tm(begins) + '</b></div>' +
        '<div class="slot-jamaat"><span class="lbl">Jamaat</span><b>' + (jamaat === null ? '—' : tm(jamaat)) + '</b></div></article>';
    };
    let html = '';
    list.forEach(function (p) {
      const cls = next && !tomorrow && next.key === p.key ? ' is-next' : (p.at * 60 <= n.secs ? ' is-past' : '');
      html += slot(cls, p.ar, p.name, p.begins, p.at);
      if (p.key === 'fajr') html += slot(' sunrise' + (day.begin.sunrise * 60 <= n.secs ? ' is-past' : ''), 'شروق', 'Sunrise', day.begin.sunrise, null);
    });
    $('prayers').innerHTML = html;

    let ex = '<span><i>Jumu\'ah</i> <b>' + T.fmt(day.jumma, true) + '</b></span>';
    if (td) ex += '<span><i>Tomorrow\'s jamaat</i> ' + PRAYERS.map(function (p) { return p.name + ' <b>' + T.fmt(td.jamaat[p.key]) + '</b>'; }).join(' · ') + '</span>';
    if (isRamadan(n)) ex = '<span><i>Ramadan</i> Sehri ends <b>' + T.fmt(day.begin.fajr, true) + '</b> · Iftar <b>' + T.fmt(day.begin.maghrib, true) + '</b></span>' + ex;
    $('extras').innerHTML = ex;
    if ($('share-wa')) {
      const lines = ['Masjid Hamza, Bradford', DOW_LONG[dow(n.y, n.m, n.d)] + ' ' + n.d + ' ' + T.MONTH_NAMES[n.m] + ' - jamaat times', ''];
      list.forEach(function (p) { lines.push(p.name + ': ' + T.fmt(p.at, true)); });
      $('share-wa').href = 'https://wa.me/?text=' + encodeURIComponent(lines.join('\n'));
    }

    if (!next) { $('next-body').innerHTML = ''; return; }
    $('next-name').textContent = next.name;
    $('next-time').textContent = 'at ' + T.fmt(next.at, true) + (tomorrow ? ' tomorrow' : '');
    const left = Math.max(0, target - n.secs);
    $('cd-h').textContent = pad(Math.floor(left / 3600));
    $('cd-m').textContent = pad(Math.floor(left % 3600 / 60));
    $('cd-s').textContent = pad(left % 60);
    return !n.frozen;
  }

  /* ---------------- timetable ---------------- */
  function renderTimetable() {
    const n = now();
    let shown = n.m;
    const bar = $('months');
    T.MONTH_NAMES.forEach(function (name, i) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = name;
      if (!T.hasMonth(i)) b.className = 'empty';
      b.onclick = function () { shown = i; draw(); };
      bar.appendChild(b);
    });

    function draw() {
      // months already gone this year show next year's dates (weekdays + clock change)
      const y = shown < n.m ? n.y + 1 : n.y;
      Array.prototype.forEach.call(bar.children, function (b, i) { b.setAttribute('aria-pressed', i === shown); });
      bar.scrollLeft = bar.children[shown].offsetLeft - bar.offsetLeft - 16; // keep the chosen month in view on phones
      $('tt-title').textContent = T.MONTH_NAMES[shown] + ' ' + y;
      const box = $('tt-body');
      if (!T.hasMonth(shown)) {
        box.innerHTML = '<div class="empty-month"><h3>' + T.MONTH_NAMES[shown] + ' timetable coming soon</h3>Please check the notice board at the masjid or call 01274 490806.</div>';
        $('tt-note').textContent = '';
        return;
      }
      const days = new Date(Date.UTC(y, shown + 1, 0)).getUTCDate();
      let rows = '', jumma = null, changed = null;
      for (let d = 1; d <= days; d++) {
        const x = T.getDay(y, shown, d), w = dow(y, shown, d);
        if (jumma === null) jumma = x.jumma;
        if (changed === null && T.shiftFor(y, shown, d) !== 0) changed = d;
        const c = function (v, cls) { return '<td' + (cls ? ' class="' + cls + '"' : '') + '>' + T.fmt(v) + '</td>'; };
        rows += '<tr class="' + (w === 5 ? 'fri ' : '') + (y === n.y && shown === n.m && d === n.d ? 'today' : '') + '">' +
          '<td class="d">' + d + '<span>' + DOW[w] + '</span></td>' +
          c(x.begin.fajr) + c(x.begin.sunrise) + c(x.begin.zohar) + c(x.begin.asr) + c(x.begin.maghrib) + c(x.begin.isha) +
          c(x.jamaat.fajr, 'j split') + c(x.jamaat.zohar, 'j') + c(x.jamaat.asr, 'j') + c(x.jamaat.maghrib, 'j') + c(x.jamaat.isha, 'j') + '</tr>';
      }
      box.innerHTML = '<div class="table-scroll"><table class="tt"><thead>' +
        '<tr><th class="d"></th><th colspan="6">Beginning times</th><th colspan="5" class="split">Jamaat times</th></tr>' +
        '<tr><th class="d">Date</th><th>Fajr</th><th>Sunrise</th><th>Zohar</th><th>Asr</th><th>Maghrib</th><th>Isha</th>' +
        '<th class="split">Fajr</th><th>Zohar</th><th>Asr</th><th>Maghrib</th><th>Isha</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
      let note = 'Jumu\'ah namaaz: ' + T.fmt(jumma, true) + '.';
      if (changed) note += ' Clocks ' + (shown === 2 ? 'go forward' : 'go back') + ' on ' + changed + ' ' + T.MONTH_NAMES[shown] + ' — times from that date already include the one-hour change.';
      $('tt-note').textContent = note;
    }
    draw();
  }


  /* ---------------- home: the week ahead ---------------- */
  function renderWeek() {
    const n = now();
    let d = { y: n.y, m: n.m, d: n.d }, rows = '';
    for (let i = 0; i < 7; i++) {
      const x = T.getDay(d.y, d.m, d.d);
      if (!x) break;
      const w = dow(d.y, d.m, d.d);
      const c = function (v, extra) { return '<td class="j">' + T.fmt(v) + (extra || '') + '</td>'; };
      rows += '<tr class="' + (i === 0 ? 'today ' : '') + (w === 5 ? 'fri' : '') + '"><td class="d">' + (i === 0 ? 'Today' : DOW_LONG[w]) + '<span>' + d.d + ' ' + T.MONTH_NAMES[d.m].slice(0, 3) + '</span></td>' +
        c(x.jamaat.fajr) + (w === 5 ? c(x.jumma, '<em>Jumu\'ah</em>') : c(x.jamaat.zohar)) + c(x.jamaat.asr) + c(x.jamaat.maghrib) + c(x.jamaat.isha) + '</tr>';
      d = nextDate(d);
    }
    if (!rows) { document.getElementById('week').style.display = 'none'; return; }
    $('week-body').innerHTML = '<div class="table-scroll"><table class="tt wk"><thead><tr><th class="d">Day</th><th>Fajr</th><th>Zohar</th><th>Asr</th><th>Maghrib</th><th>Isha</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  /* ---------------- gentle reveal on scroll ---------------- */
  function wireReveal() {
    const els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ---------------- screen display for inside the masjid ---------------- */
  function renderDisplay() {
    const n = now();
    const day = T.getDay(n.y, n.m, n.d);
    const hh = Math.floor(n.secs / 3600), mm = Math.floor(n.secs % 3600 / 60), ss = n.secs % 60;
    $('d-clock').innerHTML = ((hh % 12) || 12) + ':' + pad(mm) + ':' + pad(ss) + '<small>' + (hh >= 12 ? 'pm' : 'am') + '</small>';
    $('d-date').textContent = DOW_LONG[dow(n.y, n.m, n.d)] + ' ' + n.d + ' ' + T.MONTH_NAMES[n.m] + ' ' + n.y;
    $('d-hijri').textContent = hijri(n);
    if (!day) { $('d-slots').innerHTML = '<div class="notice">Timetable for this month is not available.</div>'; return !n.frozen; }
    const list = PRAYERS.map(function (p) {
      const isJumma = p.key === 'zohar' && day.isFriday;
      return { key: p.key, ar: isJumma ? 'جمعة' : p.ar, name: isJumma ? 'Jumu\'ah' : p.name, at: isJumma ? day.jumma : day.jamaat[p.key], begins: day.begin[p.key] };
    });
    let next = list.find(function (p) { return p.at * 60 > n.secs; }), target = next ? next.at * 60 : null, tomorrow = false;
    if (!next) { const t = nextDate(n), td = T.getDay(t.y, t.m, t.d); if (td) { next = { key: 'x', name: 'Fajr', at: td.jamaat.fajr }; target = 86400 + td.jamaat.fajr * 60; tomorrow = true; } }
    const tm = function (v) { if (v === null) return '—'; const f = T.fmt(v, true).split(' '); return f[0] + '<small>' + f[1] + '</small>'; };
    const slot = function (cls, ar, name, begins, jamaat) {
      return '<article class="slot' + cls + '"><span class="ar" lang="ar">' + ar + '</span><h3>' + name + '</h3>' +
        '<div class="slot-begins"><span class="lbl">Begins</span><b>' + tm(begins) + '</b></div>' +
        '<div class="slot-jamaat"><span class="lbl">Jamaat</span><b>' + (jamaat === null ? '—' : tm(jamaat)) + '</b></div></article>';
    };
    let html = '';
    list.forEach(function (p) {
      html += slot(next && next.key === p.key ? ' is-next' : (p.at * 60 <= n.secs ? ' is-past' : ''), p.ar, p.name, p.begins, p.at);
      if (p.key === 'fajr') html += slot(' sunrise', 'شروق', 'Sunrise', day.begin.sunrise, null);
    });
    if ($('d-slots').getAttribute('data-k') !== html) { $('d-slots').innerHTML = html; $('d-slots').setAttribute('data-k', html); }
    if (next) {
      const left = Math.max(0, target - n.secs);
      $('d-next').innerHTML = 'Next jamaat: <b>' + next.name + '</b>' + (tomorrow ? ' tomorrow' : '') + ' in <b>' + pad(Math.floor(left / 3600)) + ':' + pad(Math.floor(left % 3600 / 60)) + ':' + pad(left % 60) + '</b>';
    }
    $('d-jumma').innerHTML = 'Jumu\'ah <b>' + T.fmt(day.jumma, true) + '</b>' + (isRamadan(n) ? ' · Iftar <b>' + T.fmt(day.begin.maghrib, true) + '</b>' : '');
    return !n.frozen;
  }

  /* ---------------- settings from config.js ---------------- */
  function applyConfig() {
    const head = document.querySelector('.site-header');
    if (CFG.announcement && head) {
      const bar = document.createElement('div');
      bar.className = 'announce'; bar.setAttribute('role', 'status');
      bar.textContent = CFG.announcement;
      head.parentNode.insertBefore(bar, head.nextSibling);
    }
    const box = $('online-body');
    if (box) {
      if (/^https:\/\//.test(CFG.donateUrl || '')) {
        const link = document.createElement('a');
        link.className = 'btn btn-gold'; link.href = CFG.donateUrl; link.target = '_blank'; link.rel = 'noopener';
        link.textContent = 'Donate online now';
        const note = document.createElement('p');
        note.textContent = 'You\'ll be taken to our secure payment page. Apple Pay and Google Pay appear automatically on phones that support them.';
        box.appendChild(link); box.appendChild(note);
      } else {
        box.innerHTML = '<p class="soon">Online donations are being set up and will be available here soon. For now, please donate by bank transfer using the details below.</p>';
      }
    }
  }

  /* ---------------- donate ---------------- */
  function wireCopy() {
    document.querySelectorAll('[data-copy]').forEach(function (b) {
      b.addEventListener('click', function () {
        const text = b.getAttribute('data-copy');
        const done = function () { const old = b.textContent; b.textContent = 'Copied ✓'; setTimeout(function () { b.textContent = old; }, 1600); };
        if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () {});
      });
    });
  }

  if ($('prayers')) { if (renderHome()) setInterval(renderHome, 1000); }
  if ($('week-body')) renderWeek();
  if ($('months')) renderTimetable();
  wireReveal();
  // calendar subscription links need the site's full address
  if ($('cal-apple') && /^https?:$/.test(location.protocol)) {
    const feed = location.host + location.pathname.replace(/[^/]*$/, '') + 'jamaat.ics';
    $('cal-apple').href = 'webcal://' + feed;
    $('cal-google').href = 'https://calendar.google.com/calendar/r?cid=' + encodeURIComponent('webcal://' + feed);
  }
  if ($('display')) { if (renderDisplay()) setInterval(renderDisplay, 1000); }
  applyConfig();
  wireCopy();
})();
