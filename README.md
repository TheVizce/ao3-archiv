# AO3-Archiv

Werke von [Archive of Our Own](https://archiveofourown.org) speichern (Metadaten **und** kompletter Text) und die Tags nach eigenen Regeln organisieren. Eine einzige Datei (`index.html`), läuft auf GitHub Pages.

Adresse: https://thevizce.github.io/ao3-archiv/

## Werke hinzufügen
- **Lesezeichen (ohne Erweiterung, auch iPhone):** ＋ Hinzufügen → „Lesezeichen“. Auf AO3 bei einem Werk antippen → das ganze Werk mit allen Kapiteln landet im Archiv. Auf Listen (Lesezeichen, Für später, Serie, Suche …) wahlweise nur die Liste oder alle Werke mit Text.
- **Tampermonkey-Skript [AO3-Archiv Bridge](https://raw.githubusercontent.com/TheVizce/ao3-archiv/main/userscripts/ao3-archiv.user.js):** das Archiv lädt AO3 selbst (Links einfügen, Listen über mehrere Seiten, auf neue Kapitel prüfen, fehlende Texte nachladen). Auf AO3 erscheint „📥 Ins Archiv“.
- **Datei:** AO3 → Download → HTML, Datei einlesen.

## Tags organisieren
Zusammenfassen (Schreibweisen, A/B – B/A, mit Vorschlägen), eigene Gruppen mit Farbe, Anzeigenamen, ★ Favorit, 🙈 auf Karten ausblenden, ⛔ Werke mit dem Tag meiden, Notizen, eigene Tags pro Werk. Die AO3-Daten selbst bleiben unverändert.

## Lesen & Ordnen
- **Weiterlesen & Neue Kapitel** oben in der Werkliste
- **Leser** fürs Handy: Rand antippen blättert, wischen wechselt das Kapitel, Leisten blenden aus, Fortschritt und Restzeit
- **Mehrfachauswahl** (Status, ♥, eigene Tags, Regal, Prüfen, Löschen)
- **Regale** (eigene Listen mit Reihenfolge), **Serien** (Lesereihenfolge, fehlende Teile), **Autoren** (★ Lieblingsautor*innen, neue Werke suchen)
- **Gespeicherte Ansichten**, Tag-Filter „alle davon / einer davon“, Gruppen ausschließen
- **Volltextsuche** in den gespeicherten Texten mit Sprung zur Stelle
- **Statistik** mit gelesenen Wörtern pro Monat, Lieblings-Tags und Trend

## Dateien
- `index.html` – das Tool
- `bookmarklet/ao3-add.js` – lesbare Quelle des Lesezeichens
- `userscripts/ao3-archiv.user.js` – Bridge (nur GET an archiveofourown.org) und Knopf auf AO3

## Daten
Lokal im Browser (IndexedDB `ao3-archiv`, UI-Einstellungen in localStorage mit Präfix `ao3archiv.`). Werke, Angaben und Tag-Ordnung laufen über den gemeinsamen GitHub-Sync der [Startseite](https://thevizce.github.io/startseite/). Die Texte liegen komprimiert im privaten Repo `TheVizce/ao3-texte` und werden auf jedes Gerät mit eingerichtetem Sync geholt (auch die Home-Bildschirm-App). Der Token auf der Startseite muss dafür auch `ao3-texte` dürfen. Backup/Restore über das Menü ⋯.
