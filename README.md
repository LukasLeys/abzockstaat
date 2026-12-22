# Der Abzockstaat

Website zum Buch „Der Abzockstaat“ von Lukas Leys.

## Was liegt wo

| Ordner | Inhalt |
|---|---|
| `website/` | Die fertige Website. Diesen Ordner lädt man zum Webhoster hoch. |
| `quelle/` | Texte, Gestaltung und Bilder. Hier wird geändert. |
| `buchbilder/` | Vorlagen der 3D-Bilder (Blender) samt Umschlag. |

## Texte ändern

- Rechnungen und Textprobe: `quelle/beitraege.py`
- Startseite: `quelle/startseite.html`
- Buch, Übersicht, Autor und Rechtliches: `quelle/bau.py`
- Häufige Fragen: `quelle/helfer.py`

Danach `python3 quelle/bau.py` ausführen. Das schreibt `website/` neu und legt zusätzlich `vorschau.html` an, die ganze Website in einer Datei zum Durchklicken. Zusätzliche Pakete sind nicht nötig. `website/` nie von Hand ändern, der nächste Lauf überschreibt es.

## Vor dem Start noch offen

- [ ] Foto und Text auf der Autorenseite
- [ ] Impressum, Offenlegung und Datenschutz ausfüllen (Angaben in eckigen Klammern)
- [ ] Buchbeschreibung, Textprobe und Beiträge gegenlesen
- [ ] Anmeldung zur Leseprobe an einen Versanddienst anschließen
- [ ] E-Mail-Adressen `rechnung@` und `fehler@abzockstaat.at` einrichten

## Neue Bilder rechnen

Braucht Python mit den Paketen `bpy`, `numpy` und `Pillow`.

```
python buchbilder/buch.py s_benzin 2000 1200 22
python buchbilder/nachbearbeiten.py buchbilder/ren s_benzin
```
