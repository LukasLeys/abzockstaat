# Gemeinsame Bausteine: Bild, Fragen, Formular
def B(n,alt,w,h,x=''): return f'<img src="bild/{n}.webp" alt="{alt}" width="{w}" height="{h}" {x}>'
L='loading="lazy"'
PLUS='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M10 2v16M2 10h16"/></svg>'
F=[('Wann erscheint das Buch?','Der Termin steht noch nicht fest. Wer sich für die Leseprobe eingetragen hat, erfährt ihn zuerst.'),
('Was bekomme ich nach dem Eintragen?','Zuerst eine E-Mail zur Bestätigung. Danach das erste Kapitel, sobald es fertig ist, und die neuen Rechnungen. Abmelden geht jederzeit über den Link in jeder E-Mail.'),
('Woher stammen die Zahlen?','Aus veröffentlichten Quellen, etwa von OECD, Statistik Austria, Rechnungshof und ÖAMTC. Die Quelle steht bei jeder Zahl.'),
('Kann ich selbst eine Rechnung einschicken?','Ja. Bescheide, Gebühren und Vorschreibungen sind willkommen. Bitte schwärzen Sie vorher Ihre persönlichen Daten.')]
def lp(label='Das erste Kapitel kommt per E-Mail, sobald es fertig ist.',knopf='Leseprobe anfordern'): return f'<form class="lp" action="/api/leseprobe" method="post"><label for="m">{label}</label><input id="m" name="email" type="email" required maxlength="254" autocomplete="email" placeholder="name@beispiel.at"><button>{knopf}</button><div class="falle" aria-hidden="true"><label for="w">Bitte leer lassen</label><input id="w" name="webseite" tabindex="-1" autocomplete="off"></div><p>Dazu bekommen Sie neue Rechnungen. Abmelden geht jederzeit über den Link in jeder E-Mail. <a href="rechtliches.html#datenschutz">Datenschutz</a></p><p class="meldung" role="status"></p></form>'
