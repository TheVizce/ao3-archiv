/* AO3-Archiv – Lesezeichen (Bookmarklet), lesbare Quelle.
 * Auf archiveofourown.org antippen:
 *  - Werkseite: lädt das ganze Werk (alle Kapitel) und schickt es ans Archiv.
 *  - Liste (Lesezeichen, Für später, Serie, Suche, Tag …): schickt die Werke der Seite
 *    als Liste (nur Metadaten) oder auf Wunsch alle vollständig mit Text.
 * Übergabe per window.open + postMessage an https://thevizce.github.io/ao3-archiv/
 * (keine Größenbeschränkung, keine Daten in der Adresse).
 * Nach Änderungen: mit terser verkleinern (kein # oder % im Ergebnis) und als BOOKMARKLET in index.html eintragen.
 */
(async () => {
  const T = 'https://thevizce.github.io/ao3-archiv/', O = 'https://thevizce.github.io';
  if (!/(^|\.)archiveofourown\.org$/.test(location.hostname)) { alert('Bitte auf archiveofourown.org benutzen.'); return; }
  const w = open(T, 'ao3archiv');
  if (!w) { alert('Pop-up wurde blockiert. Bitte Pop-ups für AO3 erlauben.'); return; }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;z-index:2147483647;left:0;right:0;margin:0 auto;width:fit-content;top:12px;background:rgb(29,29,34);color:white;padding:10px 16px;border-radius:10px;font:14px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.45);max-width:90vw';
  const say = t => { box.textContent = 'AO3-Archiv: ' + t; };
  document.body.appendChild(box);
  let ready = false; const acks = new Set();
  addEventListener('message', e => {
    if (e.origin !== O || !e.data) return;
    if (e.data.ao3a === 'ready') ready = true;
    if (e.data.ao3a === 'ack') acks.add(e.data.id);
  });
  say('Verbinde …');
  for (let i = 0; i < 100 && !ready; i++) { try { w.postMessage({ ao3a: 'hello' }, O); } catch (e) {} await sleep(300); }
  if (!ready) { say('Archiv antwortet nicht. Tab des Archivs geöffnet?'); return; }
  let seq = 0;
  const send = async p => {
    const id = Date.now() + '-' + (++seq);
    for (let i = 0; i < 12 && !acks.has(id); i++) { w.postMessage(Object.assign({ ao3a: 'data', id }, p), O); for (let k = 0; k < 5 && !acks.has(id); k++) await sleep(300); }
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
  } else {
    const ids = [...new Set([...document.querySelectorAll('li.blurb .header h4.heading a[href*="/works/"]')]
      .map(a => (a.getAttribute('href').match(/\/works\/(\d+)/) || [])[1]).filter(Boolean))];
    if (!ids.length) { say('Keine Werke auf dieser Seite gefunden.'); return; }
    if (confirm(ids.length + ' Werke gefunden.\n\nOK = alle mit vollständigem Text laden (ca. ' + Math.max(1, Math.ceil(ids.length * 4 / 60)) + ' min, Seite offen lassen)\nAbbrechen = nur die Liste (Metadaten) schicken')) {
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
  }
  setTimeout(() => box.remove(), 5000);
})().catch(e => alert('AO3-Archiv: ' + e.message));
