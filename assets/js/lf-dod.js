/* ============================================================
   Little FLOW — Dny otevřených dveří (zima 2027)
   - každý termín má data-dod-date="YYYY-MM-DDTHH:MM" (začátek, Praha)
   - termín zmizí 3 h po začátku; když nezbude žádný, zmizí
     celý blok [data-dod] i volba ve formuláři [data-dod-option]
   - text volby ve formuláři se přepíše na zbývající termíny
   - test: ?dod=2027-02-01 simuluje „dnešek“
   ============================================================ */
(function () {
  'use strict';

  var HOLD_MS = 3 * 60 * 60 * 1000;
  var now = Date.now();
  try {
    var t = new URLSearchParams(location.search).get('dod');
    if (t) now = new Date(t + 'T12:00:00+01:00').getTime();
  } catch (e) {}

  function start(s) { return new Date(s + ':00+01:00').getTime(); }

  function apply() {
    var items = document.querySelectorAll('[data-dod-date]');
    Array.prototype.forEach.call(items, function (el) {
      if (now > start(el.getAttribute('data-dod-date')) + HOLD_MS) el.remove();
    });

    Array.prototype.forEach.call(document.querySelectorAll('[data-dod]'), function (box) {
      if (!box.querySelector('[data-dod-date]')) box.remove();
    });

    Array.prototype.forEach.call(document.querySelectorAll('option[data-dod-option]'), function (opt) {
      var en = (document.documentElement.lang || '').indexOf('en') === 0;
      var dates = (opt.getAttribute('data-dod-option') || '').split('|').filter(function (d) {
        var p = d.split('=');
        return now <= start(p[0]) + HOLD_MS;
      }).map(function (d) { return d.split('=')[1]; });
      if (!dates.length) { opt.remove(); return; }
      opt.textContent = (en ? 'Open Day (' : 'Den otevřených dveří (') + dates.join(', ') + (en ? ', 5 PM)' : ', od 17:00)');
    });
  }

  // tlačítko v bloku → předvybrat „Den otevřených dveří“ ve formuláři na stejné stránce
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.lf-dod a[href="#form"]');
    if (!a) return;
    var o = document.querySelector('#form option[data-lead="den_otevrenych_dveri"]');
    if (o) o.selected = true;
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
  else apply();
})();
