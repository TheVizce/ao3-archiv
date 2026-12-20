# AO3-Archiv – Hinweise für Claude

## Dieses Tool
- IndexedDB `ao3-archiv` (Version 2) mit Stores `works` (keyPath `id` = AO3-Werk-ID als String), `texts` (Kapiteltexte, keyPath `id`), `tmeta` (lokaler Text-Stand `{id, savedAt, ch}`, wird in derselben Transaktion wie `texts` geschrieben), `meta` (`META_KEYS`: `tagInfo`, `groups`, `shelves`, `views`, `authorInfo`). localStorage-Präfix `ao3archiv.` nur für UI (Filter, Ansicht, Reader-Darstellung, verworfene Vorschläge).
- Sync: Ordner `ao3-archiv/` (16 Teildateien). `collections: works (array), tagInfo (map), groups (array), shelves (array), views (array), authorInfo (map)`. Neue Meta-Daten in `META_KEYS`/`META_DEF` ergänzen – dann laufen Speichern, Sync, Backup und Import automatisch mit.
- Regale: `shelves = [{id, name, items:[Werk-IDs in Reihenfolge]}]`. Gespeicherte Ansichten: `views = [{id, name, F}]` (Filterobjekt wie `defFilters()`). Autoren: `authorInfo[Name] = {fav, checkedAt}`. `mergeItem` für `works` behält immer den neuesten `textCloud`/`textDel`.
- `SYNC.changed()` steckt in `DB.run` (`tx.oncomplete` bei readwrite außer Stores `texts`/`tmeta`).
- **Texte überall (`TextSync`):** eigenes privates Repo `TheVizce/ao3-texte`, Datei `t/<letzte 2 Ziffern>/<id>.json.gz` (gzip per CompressionStream). Token/Owner aus `ToolSync.readConfig()` (kein eigenes Token-Feld; der Token muss `ao3-texte` dürfen). Am Werk (synchronisiert): `textCloud = {at, sha, ch}`, `textDel` = Zeitpunkt „überall gelöscht“. Lokal neuer als `textCloud.at` → hochladen; älter/fehlt → herunterladen; `textDel` ≥ lokaler Stand → lokal löschen. Läuft nach jedem erfolgreichen Abgleich (`onStatus 'ok'`), nach neuem Text und beim Öffnen im Leser (`fetchNow`). Pausen: ~0,9 s pro Upload (GitHub-Grenze für Schreibvorgänge).
- Eigenschaftsnamen englisch, Oberfläche deutsch.
- Werkfelder: AO3-Metadaten (`META_FIELDS`) werden bei jedem Abruf überschrieben; Nutzerfelder (`status`, `stars`, `fav`, `notes`, `own`, `readCh`, `readPos`, `readAt`, `readDoneAt`, `addedAt`) bleiben. Werkänderungen immer über `updateWork`/`patchMany` (beide nutzen `withPatch`, das `readDoneAt` setzt). `newFrom` = erstes neues Kapitel seit dem letzten Abruf; `gone` = auf AO3 nicht mehr gefunden.
- Tag-Ordnung: `tagInfo[AO3-Tagname] = { alias, label, groups[], star, hide, block, note }`. `alias` zeigt auf den Tag, unter dem zusammengefasst wird (`canon()` folgt der Kette). Gespeicherte AO3-Tags am Werk werden nie umgeschrieben – Zusammenfassen passiert nur beim Anzeigen/Filtern.
- Leser: Leisten liegen über dem Text und blenden beim Lesen aus (`.immersive`); Rand antippen blättert seitenweise (`readerPage`), Wischen wechselt das Kapitel; Einstellungen in `RS` (localStorage).
- Vorlesen (`TTS`): Web Speech API, Absätze aus `#rContent` (`collect`), in Stücke ≤ 220 Zeichen geteilt (`split`), Stimme pro Sprache in `RS.voice` (Sprache aus `work.language` über `LANGS`); beim Start mit `pin()` festgelegt und gemerkt, `onvoiceschanged` tauscht nur gegen dieselbe Stimme (sonst Wechsel mitten im Text), Wake Lock gegen Bildschirmsperre; iOS pausiert beim Wechsel in den Hintergrund.
- Lesestelle wird gedrosselt gespeichert (30 s, Kapitelwechsel, Schließen, Seite verlassen).
- HTML von AO3/Dateien/Backups immer durch `sanitize()` (Allowlist) – das Tool teilt sich den Ursprung mit allen anderen Tools.
- Empfang vom Lesezeichen/AO3-Knopf: `postMessage` nur von `https://archiveofourown.org` (Handshake `hello` → `ready`, Daten `data` → `ack`). Lesezeichen-Quelle `bookmarklet/ao3-add.js`; nach Änderungen mit terser verkleinern (kein `#`/`%` im Ergebnis) und als `BOOKMARKLET` in `index.html` eintragen.
- Bridge (Tampermonkey, `userscripts/ao3-archiv.user.js`): Nachrichten `ao3b: ping/hello/req/res`, nur GET an archiveofourown.org, mit AO3-Anmeldung (eingeschränkte Werke). Abstand zwischen Anfragen `REQ_DELAY` (4,5 s), bei 429 warten.
- Parser orientieren sich am AO3-Quellcode (otwcode/otwarchive: `works/_meta`, `works/_work_module`, `chapters/_chapter`, `downloads/*`).

## Gemeinsame Regeln für alle Tools unter thevizce.github.io

Alle Tools laufen unter derselben Adresse und teilen sich Speicher. Übersicht, Speicheranzeige und Sync-Einstellungen: Repo `startseite` (https://thevizce.github.io/startseite/).

**Speicher**
- localStorage ist für alle Tools gemeinsam (~5 MB). Nur kleine Daten (deutlich unter 500 KB) mit dem eigenen Präfix, nie `localStorage.clear()`.
- Größere Daten in die eigene IndexedDB (Name oben). Fremde Datenbanken nie beschreiben.
- Speicherfehler sichtbar anzeigen. JSON-Export/Import muss weiter funktionieren.
- Formatänderungen: alte Daten beim Start automatisch übernehmen, alte Schlüssel erst danach entfernen.
- Vor Änderungen am Speicher dem Nutzer kurz Befund und empfohlene Variante nennen, danach eine kurze Umstiegs-Anleitung gegen Datenverlust geben.

**GitHub-Sync (`/startseite/sync-v1.js`)**
- Das Tool gleicht über `ToolSync.create({...})` mit dem privaten Repo `TheVizce/tool-daten` ab. Token und Repo trägt der Nutzer nur auf der Startseite ein (`localStorage["toolsync.config"]`). Keine eigenen Token-Felder oder eigenen GitHub-Uploads bauen.
- Nach jedem erfolgreichen Speichern muss `SYNC.changed()` aufgerufen werden (Stelle oben). Neue Speicherwege ebenfalls daran anschließen.
- Neue Datenfelder oder Listen müssen in `get`/`apply` und in `collections`/`fields` ergänzt werden, sonst werden sie nicht abgeglichen oder gehen beim Übernehmen aus der Cloud verloren.
- Einträge in Listen brauchen eine stabile `id`. IDs nie neu vergeben, nicht umbenennen.
- Ein Eintrag gelöscht = Löschung wird gemerkt. Daten nicht durch Löschen + Neuanlegen „umbauen“.
- `sync-v1.js` nicht kopieren und nicht im Tool-Repo ändern. Änderungen daran nur im Repo `startseite`, abwärtskompatibel; Inkompatibles als `sync-v2.js`.
- Das ☁︎-Feld unten links (mit ⌂ zur Startseite) kommt aus dem Sync. Keinen eigenen Zurück-Knopf bauen, der dort kollidiert.

**Sonst**
- iPhone: Kopfzeilen mit `env(safe-area-inset-top)` und `viewport-fit=cover` beibehalten.
- Direkte Pushes auf `main` sind erlaubt. Nicht gleichzeitig aus zwei Chats am selben Tool arbeiten.
- Neue Tools oder neue Datenbanken in `startseite/index.html` (Liste `TOOLS`) eintragen.
