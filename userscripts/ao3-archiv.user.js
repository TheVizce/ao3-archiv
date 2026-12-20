// ==UserScript==
// @name         AO3-Archiv Bridge
// @namespace    https://thevizce.github.io/ao3-archiv/
// @version      1.0
// @description  Lässt das AO3-Archiv Seiten von archiveofourown.org laden (umgeht die CORS-Sperre; nur GET, nur AO3) und fügt auf AO3 einen Knopf „Ins Archiv“ hinzu.
// @author       vizce
// @match        https://thevizce.github.io/ao3-archiv/*
// @match        https://archiveofourown.org/*
// @grant        GM_xmlhttpRequest
// @connect      archiveofourown.org
// @run-at       document-start
// @homepageURL  https://github.com/TheVizce/ao3-archiv
// @updateURL    https://raw.githubusercontent.com/TheVizce/ao3-archiv/main/userscripts/ao3-archiv.user.js
// @downloadURL  https://raw.githubusercontent.com/TheVizce/ao3-archiv/main/userscripts/ao3-archiv.user.js
// ==/UserScript==

(function () {
  'use strict';
  const V = 1.0;
  const TOOL = 'https://thevizce.github.io/ao3-archiv/', TOOL_ORIGIN = 'https://thevizce.github.io';

  /* ---------- Teil 1: Bridge im Archiv ---------- */
  if (location.origin === TOOL_ORIGIN) {
    // Nur lesende Anfragen an AO3
    const ALLOWED = /^https:\/\/archiveofourown\.org\/[^\s]*$/;
    const send = m => window.postMessage(m, location.origin);
    window.addEventListener('message', e => {
      const d = e.data;
      if (!d || typeof d !== 'object' || e.origin !== location.origin) return;
      if (d.ao3b === 'ping') return send({ ao3b: 'hello', v: V });
      if (d.ao3b !== 'req') return;
      if (typeof d.url !== 'string' || !ALLOWED.test(d.url)) return send({ ao3b: 'res', id: d.id, status: 0, body: 'blocked' });
      GM_xmlhttpRequest({
        method: 'GET', url: d.url, anonymous: false, timeout: 60000,  // mit AO3-Anmeldung → auch eingeschränkte Werke
        headers: { Accept: 'text/html' },
        onload: r => {
          const ra = (r.responseHeaders || '').match(/^retry-after:\s*(\S+)/im);
          send({ ao3b: 'res', id: d.id, status: r.status, body: r.responseText, finalUrl: r.finalUrl || '', retryAfter: ra ? ra[1] : null });
        },
        onerror: () => send({ ao3b: 'res', id: d.id, status: 0, body: 'network' }),
        ontimeout: () => send({ ao3b: 'res', id: d.id, status: 0, body: 'timeout' })
      });
    });
    send({ ao3b: 'hello', v: V });
    return;
  }

  /* ---------- Teil 2: Knopf auf AO3 ---------- */
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function toArchive(mode) {
    const w = open(TOOL, 'ao3archiv');
    if (!w) { alert('Pop-up wurde blockiert. Bitte Pop-ups für AO3 erlauben.'); return; }
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;z-index:2147483647;left:50%;top:12px;transform:translateX(-50%);background:#1d1d22;color:#fff;padding:10px 16px;border-radius:10px;font:14px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.45);max-width:90vw';
    const say = t => { box.textContent = 'AO3-Archiv: ' + t; };
    document.body.appendChild(box);
    let ready = false; const acks = new Set();
    const onMsg = e => {
      if (e.origin !== TOOL_ORIGIN || !e.data) return;
      if (e.data.ao3a === 'ready') ready = true;
      if (e.data.ao3a === 'ack') acks.add(e.data.id);
    };
    window.addEventListener('message', onMsg);
    try {
      say('Verbinde …');
      for (let i = 0; i < 100 && !ready; i++) { try { w.postMessage({ ao3a: 'hello' }, TOOL_ORIGIN); } catch (e) {} await sleep(300); }
      if (!ready) throw new Error('Archiv antwortet nicht.');
      let seq = 0;
      const send = async p => {
        const id = Date.now() + '-' + (++seq);
        for (let i = 0; i < 60 && !acks.has(id); i++) { if (i % 5 === 0) w.postMessage(Object.assign({ ao3a: 'data', id }, p), TOOL_ORIGIN); await sleep(300); }
        if (!acks.has(id)) throw new Error('Archiv hat nicht bestätigt');
      };
      const get = async u => {
        const r = await fetch(u, { credentials: 'include' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return { url: r.url, html: await r.text() };
      };
      const m = location.pathname.match(/\/works\/(\d+)/);
      if (m) {
        say('Lade ganzes Werk …');
        await send(Object.assign({ kind: 'work' }, await get('/works/' + m[1] + '?view_full_work=true&view_adult=true')));
        say('✓ Ans Archiv geschickt');
      } else if (mode === 'full') {
        const ids = [...new Set([...document.querySelectorAll('li.blurb .header h4.heading a[href*="/works/"]')]
          .map(a => (a.getAttribute('href').match(/\/works\/(\d+)/) || [])[1]).filter(Boolean))];
        let bad = 0;
        for (let i = 0; i < ids.length; i++) {
          say('Lade Werk ' + (i + 1) + '/' + ids.length + ' …');
          try { await send(Object.assign({ kind: 'work', quiet: true }, await get('/works/' + ids[i] + '?view_full_work=true&view_adult=true'))); }
          catch (e) { bad++; }
          if (i < ids.length - 1) await sleep(4000);
        }
        say('✓ Fertig' + (bad ? ' (' + bad + ' Fehler)' : ''));
      } else {
        await send({ kind: 'list', url: location.href, html: document.documentElement.outerHTML });
        say('✓ Liste ans Archiv geschickt');
      }
    } catch (e) { say('Fehler: ' + e.message); }
    window.removeEventListener('message', onMsg);
    setTimeout(() => box.remove(), 5000);
  }

  function addButtons() {
    if (document.querySelector('[data-ao3archiv]')) return;
    const css = 'cursor:pointer';
    // Werkseite: in die Aktionsleiste oben
    const nav = document.querySelector('ul.work.navigation.actions');
    if (nav && /\/works\/\d+/.test(location.pathname)) {
      const li = document.createElement('li');
      li.setAttribute('data-ao3archiv', '');
      li.innerHTML = '<a style="' + css + '">📥 Ins Archiv</a>';
      li.firstChild.addEventListener('click', e => { e.preventDefault(); toArchive('work'); });
      nav.insertBefore(li, nav.firstChild);
      return;
    }
    // Listen: über der ersten Werkliste
    const list = document.querySelector('ol.work.index, ol.bookmark.index, ul.index.group.work, ol.index.group');
    if (list && list.querySelector('li.blurb')) {
      const p = document.createElement('p');
      p.setAttribute('data-ao3archiv', '');
      p.style.cssText = 'margin:.5em 0;display:flex;gap:.6em;flex-wrap:wrap';
      p.innerHTML = '<a class="action" style="' + css + '">📥 Liste ins Archiv</a><a class="action" style="' + css + '">📥 Alle mit Text ins Archiv</a>';
      p.children[0].addEventListener('click', e => { e.preventDefault(); toArchive('list'); });
      p.children[1].addEventListener('click', e => { e.preventDefault(); toArchive('full'); });
      list.parentNode.insertBefore(p, list);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addButtons); else addButtons();
})();
