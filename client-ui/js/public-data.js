/* ==========================================================================
   public-data.js: what the PUBLIC site shows (PSU.data), loaded from the Laravel API
   (GET /api/public/news|announcements|events|options). The API already returns only
   published (and, for announcements, active) records. Pages wait for PSU.ready, then
   use the same synchronous PSU.data.* calls as before.
   ========================================================================== */
window.PSU = window.PSU || {};

PSU.ready = (function () {
  var base = CMS.config.apiBase + '/public';
  function load(path) {
    return fetch(base + path, { headers: { Accept: 'application/json' } }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  var cache = { news: [], announcements: [], events: [], options: { campuses: [] } };
  PSU.cache = cache;
  var dom = new Promise(function (res) {
    if (document.readyState !== 'loading') res(); else document.addEventListener('DOMContentLoaded', res);
  });
  var data = Promise.all([load('/news'), load('/announcements'), load('/events'), load('/options')]).then(function (r) {
    cache.news = r[0]; cache.announcements = r[1]; cache.events = r[2]; cache.options = r[3];
  }).catch(function () { cache.failed = true; });
  return Promise.all([data, dom]).then(function () {
    if (cache.failed) PSU.ui.toast('Unable to load content. Please try again later.');
  });
})();

PSU.data = (function () {
  var cfg = CMS.config, cache = PSU.cache, evRules = CMS.eventRules;

  function plain(html) { return CMS.sanitize.text(html || ''); }
  function campusOk(rec, campus) { return !campus || rec.campus === cfg.allCampuses || rec.campus === campus; }
  function textHit(q, parts) {
    var words = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    var hay = parts.join(' ').toLowerCase();
    return words.every(function (w) { return hay.indexOf(w) !== -1; });
  }
  function newestFirst(key) {
    return function (a, b) { return String(b[key] || '').localeCompare(String(a[key] || '')) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')); };
  }

  /* ---------- news ---------- */
  var news = {
    published: function () { return cache.news.slice().sort(newestFirst('publishedAt')); },
    /* filters: { q, campus, category } */
    list: function (f) {
      f = f || {};
      return news.published().filter(function (n) {
        return campusOk(n, f.campus) && (!f.category || n.category === f.category) &&
               textHit(f.q, [n.title, n.shortDescription, plain(n.content), n.author, n.category]);
      });
    },
    get: function (id) { return cache.news.filter(function (n) { return String(n.id) === String(id); })[0] || null; },
    categories: function () {                                   // chips: saved categories that have published news
      var used = {};
      news.published().forEach(function (n) { if (n.category) used[n.category] = true; });
      return Object.keys(used).sort();
    },
    others: function (excludeId, count) { return news.published().filter(function (n) { return n.id !== excludeId; }).slice(0, count); }
  };

  /* ---------- announcements ---------- */
  var announcements = {
    active: function () { return cache.announcements.slice().sort(newestFirst('publishedAt')); },
    list: function (f) {
      f = f || {};
      return announcements.active().filter(function (a) {
        return campusOk(a, f.campus) && textHit(f.q, [a.title, plain(a.content), a.author, a.category]);
      });
    },
    get: function (id) { return cache.announcements.filter(function (a) { return String(a.id) === String(id); })[0] || null; },
    others: function (excludeId, count) { return announcements.active().filter(function (a) { return a.id !== excludeId; }).slice(0, count); }
  };

  /* ---------- events ---------- */
  function eventCategoryName(ev) { return ev.categoryName || 'Uncategorized'; }
  function campusOfEvent(ev) { return ev.campus || cfg.allCampuses; }
  var events = {
    published: function () {
      return cache.events.slice().sort(function (a, b) {
        return String(a.startDate).localeCompare(String(b.startDate)) || String(a.startTime || '').localeCompare(String(b.startTime || ''));
      });
    },
    /* filters: { q, campus, category (category id), status } */
    list: function (f) {
      f = f || {};
      return events.published().filter(function (e) {
        var rec = { campus: campusOfEvent(e) };
        return campusOk(rec, f.campus) && (!f.category || e.categoryId === f.category) &&
               (!f.status || evRules.effectiveStatus(e) === f.status) &&
               textHit(f.q, [e.title, e.description, e.venue, e.organizer, eventCategoryName(e)]);
      });
    },
    get: function (id) { return cache.events.filter(function (e) { return String(e.id) === String(id); })[0] || null; },
    status: function (e) { return evRules.effectiveStatus(e); },
    statusLabel: function (key) { return evRules.statusLabel(key); },
    categoryName: eventCategoryName,
    campus: campusOfEvent,
    categories: function () {                                   // chips: saved categories that have published events, A-Z
      var seen = {}, out = [];
      events.published().forEach(function (e) {
        if (!seen[e.categoryId]) { seen[e.categoryId] = true; out.push({ value: e.categoryId, label: eventCategoryName(e) }); }
      });
      return out.sort(function (a, b) { return a.label.localeCompare(b.label); });
    }
  };

  function campuses() { return (cache.options.campuses || []).map(function (c) { return c.name; }); }

  return { news: news, announcements: announcements, events: events, campuses: campuses };
})();
