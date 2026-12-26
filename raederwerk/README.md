# Räderwerk

Ein rechenbares Modell der österreichischen und der deutschen Volkswirtschaft: Hebel verstellen, Wirkung auf Wirtschaftsleistung, Preise, Löhne, Kredit, 20 Branchen und zwölf Einkommensgruppen über zehn Jahre sehen. Das Konzept steht in `../docs/superpowers/specs/2026-12-25-wirtschaftsmodell-design.md`.

| Befehl | Wirkung |
|---|---|
| `npm ci` | Werkzeuge installieren (Node 22.18 oder neuer) |
| `npm run bauen` | `dist/oeffentlich/index.html` und `dist/privat/index.html` erzeugen, je eine eigenständige Datei mit beiden Ländern |
| `npm run pruefen` | alle Prüfungen beider Länder (`pruefen:de`, `pruefen:at` einzeln): Buchhaltung, Vergleich mit den Vorbildmodellen, Steuerrecht, Gegenproben, Oberfläche |
| `npm run typen` | Typprüfung |
| `npm run daten` | Daten von Eurostat, EZB und Bundesbank neu laden und kalibrieren |

## Aufbau

- `src/modell/` rechnet und kennt die Oberfläche nicht. Gleichungen sind Daten (`modell.ts`), Stellgrößen stehen mit Band, Status und Quelle in `parameter.ts` des Landes.
- `src/land/de/` und `src/land/at/` enthalten alles Landesspezifische: Steuerrecht, Hebel, Stellgrößen, Kalibrierung, Texte. Der übrige Code importiert `#land`. Ohne Angabe ist das Deutschland, mit `node --conditions=at` Österreich.
- `src/oberflaeche/` zeichnet. `PRIVAT` wird beim Bauen gesetzt.
- `daten/` lädt und kalibriert, `daten/roh/<land>/` enthält die geladenen Rohdaten.
- `pruefung/gemeinsam/` läuft für beide Länder, `pruefung/de/` und `pruefung/at/` nur für eines. Die Lohnabrechnung für Österreich wird gegen die Brutto-Netto-Tabelle 2026 der Wirtschaftskammer geprüft.
- `pruefung/de/gettsim_referenz.py` erzeugt die Vergleichswerte aus GETTSIM. GETTSIM steht unter AGPL und wird nicht mit ausgeliefert.

## Veröffentlichen

Die öffentliche Datei kann überall als statische Seite liegen. Die private Datei enthält keine Anmeldung; sie gehört auf eine eigene Adresse hinter Cloudflare Access.
