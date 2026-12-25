# Räderwerk

Ein rechenbares Modell der deutschen Volkswirtschaft: Hebel verstellen, Wirkung auf Wirtschaftsleistung, Preise, Löhne, Kredit, 20 Branchen und zwölf Einkommensgruppen über zehn Jahre sehen. Das Konzept steht in `../docs/superpowers/specs/2026-12-25-wirtschaftsmodell-design.md`.

| Befehl | Wirkung |
|---|---|
| `npm ci` | Werkzeuge installieren (Node 22.18 oder neuer) |
| `npm run bauen` | `dist/oeffentlich/index.html` und `dist/privat/index.html` erzeugen, je eine eigenständige Datei |
| `npm run pruefen` | alle Prüfungen: Buchhaltung, Bundesbank-Vergleich, Steuerrecht, Empirie, Oberfläche |
| `npm run typen` | Typprüfung |
| `npm run daten` | Eurostat- und Bundesbankdaten neu laden und kalibrieren |

## Aufbau

- `src/modell/` rechnet und kennt die Oberfläche nicht. Gleichungen sind Daten (`modell.ts`), Stellgrößen stehen mit Band, Status und Quelle in `parameter.ts`, das Steuerrecht in `recht.ts`.
- `src/oberflaeche/` zeichnet. `PRIVAT` wird beim Bauen gesetzt.
- `daten/` lädt und kalibriert, `daten/roh/` enthält die geladenen Rohdaten.
- `pruefung/gettsim_referenz.py` erzeugt die Vergleichswerte aus GETTSIM. GETTSIM steht unter AGPL und wird nicht mit ausgeliefert.

## Veröffentlichen

Die öffentliche Datei kann überall als statische Seite liegen. Die private Datei enthält keine Anmeldung; sie gehört auf eine eigene Adresse hinter Cloudflare Access.
