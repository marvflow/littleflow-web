/* ============================================================
   Little FLOW — Dny otevřených dveří (stejný princip jako skolaflow.cz)

   Termíny jsou v HTML (data-dod-date="YYYY-MM-DDTHH:MM", čas Praha).
   - [data-dod-date]   termín (dlaždice, volba ve formuláři, štítek) — zmizí 3 h po začátku
   - [data-dod]        kontejner — zmizí, když v něm nezbude žádný termín
   - [data-dod-next]   doplní se nejbližší termín („út 19. ledna · 17:00“)
   - [data-dod-more]   „Další termíny“ — nejbližší se v něm skryje
   - [data-dod-pick]   tlačítko: "next" nebo "YYYY-MM-DD" → vybere termín ve formuláři
                       (#form na stránce), jinak přejde na úvodní stránku ./?termin=…#form
   - ?termin=YYYY-MM-DD / ?zajem=dod předvybere termín ve formuláři
   - test: ?dodnow=2027-02-01 simuluje „dnešek“
   ============================================================ */
(function () {
  'use strict';

  var HOLD_MS = 3 * 60 * 60 * 1000;
  var EN = (document.documentElement.lang || '').indexOf('en') === 0;
  var now = Date.now();
  var q;
  try { q = new URLSearchParams(location.search); } catch (e) { q = { get: function () { return null; } }; }
  if (q.get('dodnow')) now = new Date(q.get('dodnow') + 'T12:00:00+01:00').getTime();

  function start(s) { return new Date(s + ':00+01:00').getTime(); }
  function upcoming(el) { return now <= start(el.getAttribute('data-dod-date')) + HOLD_MS; }

  function formSelect() {
    var f = document.getElementById('form');
    return f ? f.querySelector('select[name="zajem"]') : null;
  }

  function dodOptions(sel) {
    return sel ? Array.prototype.slice.call(sel.querySelectorAll('option[data-dod-day]')) : [];
  }

  function select(day) {
    var sel = formSelect();
    var opts = dodOptions(sel);
    if (!opts.length) return false;
    var o = opts[0];
    if (day && day !== 'next') {
      for (var i = 0; i < opts.length; i++) if (opts[i].getAttribute('data-dod-day') === day) { o = opts[i]; break; }
    }
    o.selected = true;
    try { sel.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {}
    return true;
  }

  function apply() {
    // 1) minulé termíny pryč
    Array.prototype.forEach.call(document.querySelectorAll('[data-dod-date]'), function (el) {
      if (!upcoming(el)) el.remove();
    });
    var left = Array.prototype.slice.call(document.querySelectorAll('[data-dod-date]'))
      .map(function (el) { return el.getAttribute('data-dod-date'); })
      .sort();
    var next = left[0] || null;

    // 2) prázdné kontejnery pryč
    Array.prototype.forEach.call(document.querySelectorAll('[data-dod]'), function (box) {
      if (!box.querySelector('[data-dod-date]')) box.remove();
    });

    // 3) nejbližší termín
    if (next) {
      var d = new Date(start(next));
      var MONTHS = EN
        ? ['January','February','March','April','May','June','July','August','September','October','November','December']
        : ['ledna','února','března','dubna','května','června','července','srpna','září','října','listopadu','prosince'];
      var DAYS = EN ? ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'] : ['ne','po','út','st','čt','pá','so'];
      var label = EN
        ? DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' · ' + next.slice(11)
        : DAYS[d.getDay()] + ' ' + d.getDate() + '. ' + MONTHS[d.getMonth()] + ' · ' + next.slice(11);
      Array.prototype.forEach.call(document.querySelectorAll('[data-dod-next]'), function (el) { el.textContent = label; });
      Array.prototype.forEach.call(document.querySelectorAll('[data-dod-more]'), function (el) {
        var n = el.querySelector('[data-dod-date="' + next + '"]');
        if (n) n.remove();
        if (!el.querySelector('[data-dod-date]')) el.remove();
      });
    }

    // 4) předvýběr z adresy (?termin=…) nebo z reklamy (?zajem=dod)
    var sel = formSelect();
    if (sel && dodOptions(sel).length) {
      var t = q.get('termin');
      var z = '';
      try { z = (sessionStorage.getItem('lf_zajem') || '').toLowerCase(); } catch (e) {}
      if (t) select(t);
      else if (!sel.value && /^(dod|open-day|openday)$/.test(z)) select('next');
    }
  }

  // klik na termín / „Rezervovat místo“
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-dod-pick]');
    if (!a) return;
    var day = a.getAttribute('data-dod-pick');
    e.preventDefault();
    if (select(day)) {
      var f = document.getElementById('form');
      if (f) setTimeout(function () { f.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50);
      try { window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: 'lf_dod_pick', dod_day: day }); } catch (err) {}
    } else {
      location.href = './?termin=' + encodeURIComponent(day) + '#form';
    }
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
  else apply();
})();
