/* toolo — официальные показатели по годам. Файл правится через админку (/admin), вручную не редактировать.
   Каждый год действует с даты from; калькуляторы сами берут текущий год по дате. */
window.TOOLO_RATES = /*DATA*/{
 "updated": "2026-12-26",
 "years": {
  "2026": {
   "from": "2026-01-01",
   "mrp": 4325,
   "mzp": 85000,
   "pm": 50851,
   "minpen": 69049,
   "minbase": 35596,
   "soc": 4325,
   "opvr": 3.5
  },
  "2027": {
   "from": "2027-01-01",
   "mrp": 4693,
   "mzp": 110000,
   "pm": 55173,
   "minpen": 74919,
   "minbase": 38622,
   "soc": 4325,
   "opvr": 4.5
  }
 },
 "baseRate": 15.75,
 "notice": { "ru": "", "kk": "", "en": "" }
}/*END*/;
(function (R) {
  // текущий год: последний, чья дата начала уже наступила (по времени Астаны)
  R.cur = function () {
    var now = Date.now(), best = null;
    Object.keys(R.years).sort().forEach(function (y) { if (Date.parse(R.years[y].from + 'T00:00:00+05:00') <= now) best = y; });
    return best || Object.keys(R.years).sort()[0];
  };
  R.list = function () { return Object.keys(R.years).sort().reverse(); };
})(window.TOOLO_RATES);
