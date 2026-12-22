# Der Abzockstaat

Website zum Buch „Der Abzockstaat“ von Lukas Leys.

## Was liegt wo

| Ordner | Inhalt |
|---|---|
| `website/` | Die fertige Website. Cloudflare liefert genau diesen Ordner aus. |
| `quelle/` | Texte, Gestaltung und Bilder. Hier wird geändert. |
| `worker/` | Die Anmeldung zur Leseprobe: eintragen, bestätigen, abmelden. |
| `buchbilder/` | Vorlagen der 3D-Bilder (Blender) samt Umschlag. |

## Texte ändern

- Rechnungen und Textprobe: `quelle/beitraege.py`
- Startseite: `quelle/startseite.html`
- Buch, Übersicht, Autor und Rechtliches: `quelle/bau.py`
- Häufige Fragen: `quelle/helfer.py`

Danach `python3 quelle/bau.py` ausführen. Das schreibt `website/` neu und legt zusätzlich `vorschau.html` an, die ganze Website in einer Datei zum Durchklicken. Zusätzliche Pakete sind nicht nötig. `website/` nie von Hand ändern, der nächste Lauf überschreibt es.

## Veröffentlichen

Die Seite läuft als Cloudflare Worker mit dem Namen `abzockstaat`, eingestellt in `wrangler.jsonc`. Von Hand geht es mit `npx wrangler deploy`.

Solange in `quelle/bau.py` `TESTBETRIEB=True` steht, dürfen Suchmaschinen die Seite nicht aufnehmen.

## Anmeldung zur Leseprobe

Wer sich einträgt, bekommt eine E-Mail und bestätigt darin die Adresse. Erst dann zählt die Anmeldung. Unbestätigte Adressen werden nach etwa einer Woche gelöscht, nach einer Abmeldung sofort. Die Liste liegt bei Cloudflare in der EU, den Versand macht Brevo.

Einrichten, sobald die Domain da ist:

1. Bei Brevo ein Konto anlegen und die Domain `abzockstaat.at` als Absender bestätigen.
2. Bei Brevo einen API-Schlüssel erzeugen.
3. Bei Cloudflare den Worker `abzockstaat` öffnen, **Settings**, **Variables and Secrets**, **Add**. Typ **Secret**, Name `BREVO_SCHLUESSEL`, Schlüssel einfügen, **Deploy**. Der Schlüssel gehört nie in dieses Repository.
4. Prüfen, ob Brevo Klicks und Öffnungen misst, und das abschalten oder in den Datenschutz aufnehmen.

Ohne Schlüssel antwortet das Formular, dass die Anmeldung in Kürze öffnet, und speichert nichts. Der Absender ist `leseprobe@abzockstaat.at`, ein anderer geht über das Secret `ABSENDER`. Pro Tag gehen höchstens 250 Bestätigungen hinaus, weil Brevo gratis 300 E-Mails erlaubt (`TAGESGRENZE` in `worker/index.js`).

Liste ansehen: bei Cloudflare unter **Durable Objects** die Klasse `Liste` öffnen, **Data Studio**, Name `leseprobe`, Tabelle `anmeldung`.

Am eigenen Rechner testen: `npx wrangler dev --var LOKAL:1`

## Vor dem Start noch offen

- [ ] Foto und Text auf der Autorenseite
- [ ] Impressum, Offenlegung und Datenschutz ausfüllen (Angaben in eckigen Klammern)
- [ ] Buchbeschreibung, Textprobe und Beiträge gegenlesen
- [ ] Versand der Leseprobe bei Brevo einrichten (siehe oben)
- [ ] Versand des ersten Kapitels und neuer Rechnungen an die Liste bauen
- [ ] `TESTBETRIEB` auf `False` stellen
- [ ] E-Mail-Adressen `rechnung@` und `fehler@abzockstaat.at` einrichten

## Neue Bilder rechnen

Braucht Python mit den Paketen `bpy`, `numpy` und `Pillow`.

```
python buchbilder/buch.py s_benzin 2000 1200 22
python buchbilder/nachbearbeiten.py buchbilder/ren s_benzin
```
