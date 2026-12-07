/* Laneworks site measurement: Meta Pixel + LinkedIn Insight Tag + ad attribution + lead events.
   Pixel: Laneworks | getlaneworks.com (1120660844173074).
   UK/EU visitors are asked first; everyone else is measured as the privacy page says. */
(function () {
  var PIXEL = '1120660844173074';
  var LI_PARTNER = '10563212';   /* LinkedIn Insight Tag, ad account 561190034 */
  var LI_LEAD = null;            /* LinkedIn conversion id for "Forward-3 request submitted"; set once created */
  var DAY = 864e5, KEEP = 90 * DAY;
  var ls = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
             set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  function cookie(n, v, ms) { try { document.cookie = n + '=' + encodeURIComponent(v) + ';path=/;max-age=' + Math.floor(ms / 1000) + ';SameSite=Lax;Secure'; } catch (e) {} }
  function rid(n) { var c = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', s = ''; for (var i = 0; i < n; i++) s += c[Math.floor(Math.random() * c.length)]; return s; }

  /* 1. Keep where the visitor came from (first touch and last touch). */
  var q = new URLSearchParams(location.search), src = {};
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid'].forEach(function (k) { if (q.get(k)) src[k] = q.get(k); });
  if (Object.keys(src).length) {
    src.landing = location.pathname; src.ts = Date.now();
    ls.set('lw_last', JSON.stringify(src));
    if (!ls.get('lw_first')) ls.set('lw_first', JSON.stringify(src));
    if (src.fbclid) cookie('_fbc', 'fb.1.' + Date.now() + '.' + src.fbclid, KEEP);
  }
  var last = {}; try { last = JSON.parse(ls.get('lw_last') || '{}'); } catch (e) {}
  var vid = ls.get('lw_vid'); if (!vid) { vid = rid(6); ls.set('lw_vid', vid); }

  /* 2. Reference code carried in every email a visitor sends us, so each lead can be tied to its ad. */
  function refCode() { var c = (last.utm_content || 'direct').split('_')[0].toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); return c + '-' + vid; }

  /* 3. Consent: ask UK/EU visitors first. */
  var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  var askFirst = /^(Europe|Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe))\//.test(tz);
  var choice = ls.get('lw_consent');
  var on = false;

  function ck(n) { var m = document.cookie.match('(?:^|; )' + n + '=([^;]*)'); return m ? decodeURIComponent(m[1]) : ''; }
  /* Server copy of every event (same event_id, so Meta counts it once). Reaches us even when the Meta script is blocked. */
  function mirror(name, data, id) {
    if (!on) return;
    try {
      var body = JSON.stringify({ event: name, url: location.href.split('#')[0], id: id, vid: vid, fbp: ck('_fbp'), fbc: ck('_fbc'), data: data || {}, src: last });
      var blob = new Blob([body], { type: 'text/plain' });
      if (!(navigator.sendBeacon && navigator.sendBeacon('https://desk.getlaneworks.com/e', blob)))
        fetch('https://desk.getlaneworks.com/e', { method: 'POST', body: body, keepalive: true, mode: 'no-cors' });
    } catch (e) {}
  }
  function track(name, data, id) { id = id || (name.charAt(0).toLowerCase() + vid + Date.now().toString(36)); if (window.fbq) fbq('track', name, data || {}, { eventID: id }); mirror(name, data, id); }

  function loadLinkedIn() {
    try {
      window._linkedin_partner_id = LI_PARTNER;
      window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
      window._linkedin_data_partner_ids.push(LI_PARTNER);
      if (!window.lintrk) { window.lintrk = function (a, b) { window.lintrk.q.push([a, b]); }; window.lintrk.q = []; }
      var s = document.getElementsByTagName('script')[0], b = document.createElement('script');
      b.type = 'text/javascript'; b.async = true; b.src = 'https://snap.licdn.com/li.lms-analytics/insight.min.js';
      s.parentNode.insertBefore(b, s);
    } catch (e) {}
  }
  /* Called by pages when a forward-3 request is submitted. */
  window.lwLeadDone = function () { try { if (on && LI_LEAD && window.lintrk) window.lintrk('track', { conversion_id: LI_LEAD }); } catch (e) {} };

  function loadPixel() {
    if (on) return; on = true;
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v;
      s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', PIXEL, { external_id: vid });
    loadLinkedIn();
    track('PageView');
    var p = location.pathname;
    if (/forward-?3|leak-check|sample|pricing|check/.test(p)) track('ViewContent', { content_name: p.replace(/^\/|\.html$/g, '') || 'home', content_category: last.utm_campaign || 'organic' });
  }
  function banner() {
    var b = document.createElement('div');
    b.setAttribute('role', 'dialog');
    b.style.cssText = 'position:fixed;left:16px;right:16px;bottom:16px;max-width:560px;margin:0 auto;background:#0B1A2E;color:#fff;padding:14px 16px;border-radius:10px;font:14px/1.45 system-ui,sans-serif;z-index:9999;box-shadow:0 6px 24px rgba(0,0,0,.25)';
    b.innerHTML = 'We use Meta and LinkedIn cookies to see which of our ads bring people here. <a href="/privacy.html" style="color:#FFB27A">Privacy</a>' +
      '<div style="margin-top:10px;display:flex;gap:8px"><button data-v="yes" style="background:#F26B1D;color:#fff;border:0;border-radius:6px;padding:8px 14px;font:inherit;cursor:pointer">Accept</button>' +
      '<button data-v="no" style="background:transparent;color:#fff;border:1px solid #fff;border-radius:6px;padding:8px 14px;font:inherit;cursor:pointer">Decline</button></div>';
    b.addEventListener('click', function (e) { var v = e.target.getAttribute && e.target.getAttribute('data-v'); if (!v) return;
      ls.set('lw_consent', v); b.remove(); if (v === 'yes') loadPixel(); });
    document.body.appendChild(b);
  }
  if (!askFirst || choice === 'yes') loadPixel();
  else if (!choice) { if (document.body) banner(); else document.addEventListener('DOMContentLoaded', banner); }

  /* 4. Lead events: any email link click. Forward-3 / quote address = Lead, anything else = Contact. */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="mailto:"]'); if (!a) return;
    var href = a.getAttribute('href'), to = href.slice(7).split('?')[0].toLowerCase();
    var isLead = /quotes\.getlaneworks\.com$/.test(to), ref = refCode(), evid = 'm' + vid + Date.now().toString(36);
    if (href.indexOf('ref ') === -1) {
      var subj = /[?&]subject=([^&]*)/.exec(href), s = subj ? decodeURIComponent(subj[1]) : (isLead ? 'Forward 3' : 'Enquiry');
      var rest = href.replace(/[?&]subject=[^&]*/, '').split('?');
      var qs = (rest[1] ? rest[1] + '&' : '') + 'subject=' + encodeURIComponent(s + ' [ref ' + ref + ']');
      a.setAttribute('href', rest[0] + '?' + qs);
    }
    var data = { content_name: location.pathname.replace(/^\/|\.html$/g, '') || 'home', content_category: last.utm_campaign || 'organic', lead_ref: ref, ad: last.utm_content || '' };
    track(isLead ? 'Lead' : 'Contact', data, evid);
    if (window.gtag) gtag('event', isLead ? 'generate_lead' : 'contact', { lead_ref: ref, ad: last.utm_content || '', campaign: last.utm_campaign || '' });
  }, true);
})();
