# Räderwerk: ein rechenbares Gesamtmodell der deutschen Volkswirtschaft

Konzept, Stand 25.12.2026. „Räderwerk“ ist ein Arbeitstitel.

## 1. Absicht

Ein Volkswirt hat die Zusammenhänge einer Volkswirtschaft im Kopf, kann sie aber nicht
durchrechnen. Räderwerk macht dieses Kopfmodell rechenbar: Man verstellt einen
Politikhebel (Leitzins, Mindestlohn, Steuersatz) und sieht, in welche Richtung, wie
stark und wie schnell sich alle anderen Größen bewegen, bis hinunter zu einzelnen
Branchen und Einkommensgruppen.

Es entstehen zwei Fassungen auf derselben Rechenmaschine:

- **Öffentlich**, neben dem Buch „Der Abzockstaat“: Leser drehen selbst an Steuern,
  Abgaben und Zinsen. Jede Zahl ist belegt, jede Unsicherheit sichtbar.
- **Privat**, für den Autor: alle Parameter frei, eigene Szenarien, Export.

## 2. Ziele, Nicht-Ziele, Anti-Ziele

**Ziele**

1. Jedes Zahnrad ist eine sichtbare Gleichung mit Parametern, Bandbreite und Quelle.
2. Wirkungen erscheinen als Abweichung von einem Basisszenario, vierteljährlich über
   zehn Jahre, mit Unsicherheitsband.
3. Die Buchhaltung geht auf: Jede Zahlung hat Absender und Empfänger, jede Schuld ist
   jemandes Forderung.
4. Das Modell reproduziert veröffentlichte Referenzwerte (Abschnitt 9).
5. Eine Reglerbewegung liefert in unter 200 Millisekunden ein neues Ergebnis.

**Nicht-Ziele**

- Keine Konjunkturprognose. Das Modell beantwortet „Was wäre anders, wenn …“, nicht
  „Wie hoch ist das BIP 2028“.
- Keine eigene ökonometrische Schätzung in der ersten Fassung. Parameter stammen aus
  der Literatur und werden kalibriert.
- Kein Mehrländermodell. Das Ausland ist ein einziger Block.
- Keine Abbildung einzelner Unternehmen oder Personen.

**Anti-Ziele** (wären ein Scheitern, auch wenn es technisch läuft)

- Scheingenauigkeit: eine Zahl ohne Band, wo die Forschung uneins ist.
- Eine Blackbox, deren Ergebnis man glauben muss.
- Parameter, die so gewählt sind, dass sie die These des Buchs stützen. Die
  öffentliche Fassung nutzt die Zentralwerte der Literatur, auch wenn sie dem Buch
  widersprechen.

## 3. Rahmenbedingungen

- **Land und Takt:** Deutschland, Quartale, Basisjahr 2024 (letztes Jahr mit
  vollständigen Input-Output-Tabellen).
- **Öffentliche Daten:** Destatis GENESIS (Lizenz dl-de/by-2-0), Bundesbank, Eurostat
  FIGARO, EZB.
- **Lizenz:** Eigener Code, keine Übernahme von AGPL-Code. GETTSIM dient nur als
  Prüfmaßstab in Tests, nicht als Bestandteil.
- **Betrieb:** Rechnet vollständig im Browser, ohne Server. Auslieferung über
  Cloudflare wie die Buch-Website.
- **Rechtsstand:** Steuer- und Abgabenrecht 2026.

## 4. Wege

| Weg | Was dafür spricht | Was dagegen spricht |
|---|---|---|
| **1. Eigenes Gleichungsmodell nach Bundesbank-Bauplan** (gewählt) | Jedes Zahnrad sichtbar und einstellbar; schnell genug für Regler; alle Hebel abbildbar | Kalibriert statt geschätzt; Qualität hängt an der Prüfung gegen Referenzwerte |
| 2. Agentenmodell (BeforeIT.jl) auf Deutschland umkalibrieren | Branchen, Bilanzen, Ungleichheit von Haus aus | Hebel Mindestlohn und Steuertarif fehlen; Ergebnisse schwanken je Lauf; AGPL; kein „Räderwerk“ zeigbar |
| 3. Mehrsektoren-DSGE der Bundesbank (EMuSe) erweitern | Institutionelles Gewicht, 62 Branchen | MATLAB/Dynare; ein Durchschnittshaushalt; Blackbox für Leser |

Gewählt wurde Weg 1, weil er als einziger das Bild der einstellbaren Zahnräder
trägt. Die EZB begründet semi-strukturelle Modelle ähnlich: mehr Detail in einem
konsistenten Buchhaltungsrahmen, leichter zu spezifizieren. Die EZB-Metaanalyse
zeigt außerdem, dass diese Modellklasse näher an der Empirie liegt als DSGE-Modelle.

## 5. Aufbau

Drei Schichten, die jedes Quartal Daten austauschen:

```
            Hebel (Leitzins, Mindestlohn, Steuern, Abgaben, Staatsausgaben)
                                   |
   +-------------------------------v--------------------------------+
   |  MAKROKERN  6 Sektoren, Bestände und Ströme, ~70 Verhaltensgl. |
   +------^---------------------+--------------------^--------------+
          | Endnachfrage,       | Löhne, Preise,     | verfügbares
          | Lohnsatz, Zinsen    | Beschäftigung      | Einkommen, Steuern
   +------v---------------+   +-v--------------------+--------------+
   | BRANCHENSCHICHT      |   | HAUSHALTSSCHICHT                     |
   | 20 Branchen,         |-->| 10 Einkommenszehntel x Haushaltstyp, |
   | Input-Output         |   | Steuer- und Transferrecht 2026       |
   +----------------------+   +--------------------------------------+
     Branchenpreise und -löhne fließen in die Warenkörbe der Zehntel
```

### 5.1 Makrokern

**Sektoren:** private Haushalte, nichtfinanzielle Unternehmen, Banken, Staat
(Gebietskörperschaften und Sozialversicherung getrennt ausgewiesen), Zentralbank,
Ausland.

**Buchhaltung:** eine Transaktionsmatrix (Ströme) und eine Bilanzmatrix (Bestände).
Jede Spalte ist ein Sektor, jede Zeile summiert sich zu null. Bestände ergeben sich
aus Vorquartal plus Strom plus Umbewertung. Finanzinstrumente: Bargeld und Einlagen,
Kredite (Unternehmen, Wohnungsbau, Konsum), Staatsanleihen, Aktien und Beteiligungen,
Immobilien als Sachvermögen der Haushalte.

**Blöcke und ihre Gleichungen.** Jede Verhaltensgleichung hat die
Fehlerkorrekturform: ein langfristiger Zielwert und eine Anpassungsgeschwindigkeit.
Das trennt „wie stark“ von „wie schnell“ und gibt für beides einen Regler.

| Block | Langfristiger Zusammenhang | Wichtigste Parameter |
|---|---|---|
| Angebot | Produktionspotenzial aus Arbeit, Kapital, Produktivität (Cobb-Douglas); Produktionslücke | Lohnquote, Trendproduktivität |
| Konsum | je Einkommenszehntel: Konsum aus verfügbarem Einkommen und Nettovermögen | Konsumquote je Zehntel, Vermögenseffekt |
| Unternehmensinvestitionen | Zielkapitalstock aus Produktion und Kapitalnutzungskosten; Kreditkonditionen | Elastizität zu Nutzungskosten, Akzelerator |
| Wohnungsbau | Realeinkommen, Hypothekenzins, Hauspreise relativ zu Baukosten | Zinselastizität |
| Hauspreise | Einkommen, Hypothekenzins, Wohnungsbestand | Zinselastizität |
| Arbeitsnachfrage | Produktion und Reallohn, nach drei Qualifikationsstufen | Eigenlohnelastizitäten |
| Arbeitsangebot | Nettolohn und Grenzbelastung aus der Haushaltsschicht | Elastizitäten nach Haushaltstyp |
| Löhne | Anspannung am Arbeitsmarkt, erwartete Inflation, Produktivität; Mindestlohn als Untergrenze | Steigung der Lohn-Phillipskurve |
| Preise | Aufschlag auf Lohnstückkosten, Importpreise, indirekte Steuern (über die Branchenschicht) | Überwälzungsgrade |
| Zinsen | Leitzins → Geldmarkt → langer Zins (erwartete kurze Zinsen plus Laufzeitprämie) → Kredit- und Einlagenzinsen | Weitergabe und Verzögerung je Zinsart |
| Kredit | Kreditnachfrage aus Investitionen, Wohnungsbau, Zins; Kreditangebot über Bankkapital | Zinselastizität der Kreditnachfrage |
| Wechselkurs | Zinsparität gegenüber dem Rest der Welt, gedämpft | Gewicht Deutschlands im Euroraum |
| Exporte | Weltnachfrage und preisliche Wettbewerbsfähigkeit | Preis- und Nachfrageelastizität |
| Importe | Nachfragekomponenten mit eigenem Importgehalt; relative Preise | Importgehalt je Komponente |
| Staat | Einnahmen je Steuerart aus der Haushaltsschicht, Ausgaben, Zinslast, Schuldenstand | Finanzierungsregel |

**Geldpolitik.** Der Leitzins ist ein Hebel. Standardmäßig reagiert die EZB nicht
auf rein deutsche Schocks. Zuschaltbar ist eine Zinsregel, in die deutsche Inflation
und Produktionslücke mit dem Gewicht Deutschlands im Euroraum eingehen.

**Finanzierungsregel des Staates.** Wählbar: Mehrausgaben über Schulden (Standard),
über eine bestimmte Steuer oder über Ausgabenkürzung. Ohne diese Wahl ist kein
fiskalisches Ergebnis interpretierbar.

**Erwartungen.** Rückwärtsgewandt wie im Bundesbank-Modell: Inflationserwartungen
folgen der vergangenen Inflation und einem Anker beim Inflationsziel. Das
Ankergewicht ist ein Regler.

**Umfang.** Rund 70 Verhaltensgleichungen; mit Definitionen und
Buchhaltungsidentitäten 150 bis 250 Gleichungen (das Bundesbank-Modell hat 258).

**Schließung der Buchhaltung** (Festlegung des Entwurfs):

- Einlagen sind der Puffer der Haushalte. Das übrige Finanzvermögen verteilt sich
  mit festen Anteilen auf Anleihen und Aktien und wird umbewertet.
- Staatsanleihen, die Haushalte nicht halten, nehmen Banken und Ausland auf.
- Banken gleichen ihre Bilanz über Zentralbankkredit aus; der Saldo gegenüber dem
  Ausland läuft über die Zentralbank (TARGET).
- Der Aktienkurs folgt den abgezinsten Unternehmensgewinnen. Gewinne werden mit
  fester Quote ausgeschüttet, der Rest bleibt im Unternehmen.
- Vermögen je Einkommenszehntel wächst aus dem Sparen des Zehntels und wird auf
  die Summe des Haushaltssektors abgeglichen.

**Zuständigkeiten.** Jede Größe hat genau einen Ort, an dem sie entsteht:

| Größe | Entsteht in | Die anderen Schichten |
|---|---|---|
| Nachfrage-Aggregate, Zinsen, Kredit, Durchschnittslohn | Makrokern | Branchen verteilen und werden je Runde auf die Summen des Kerns skaliert |
| Verbraucherpreisniveau | Branchenschicht (Summe über Verwendungszwecke) | Kern übernimmt es; keine eigene Preisgleichung im Endausbau |
| Beschäftigung gesamt | Makrokern (Arbeitsnachfrage nach Qualifikation) | Branchen verteilen nach Produktion; Okun-Koeffizient ist nur Kontrollgröße |
| Konsum je Zehntel, Steueraufkommen | Haushaltsschicht | Kern summiert |
| Importe | Makrokern | feste Importanteile der Branchen gelten im Basispfad; die Elastizität von 1,5 nur für kurzfristige Abweichungen |
| Branchenlöhne | Durchschnittslohn mal fester Branchenrelation, plus Mindestlohnwirkung | – |

Die Produktionsfunktion fasst Arbeit dreier Qualifikationsstufen mit begrenzter
Austauschbarkeit zusammen (geschachtelte CES-Funktion); nur so passen die
unterschiedlichen Lohnelastizitäten.

**Mindestlohn als eigener Block.** Der Mindestlohn läuft nicht durch die
allgemeine Arbeitsnachfrage, denn deren Elastizität für Geringqualifizierte
(−1,05) widerspräche den geprüften Befunden zum Mindestlohn (nahe null). Der Block
rechnet: Lohnlücke je Branche aus dem Anteil betroffener Jobs; Ausstrahlung nach
oben, linear abnehmend bis zum 1,33-Fachen des Mindestlohns; Beschäftigungswirkung
mit den Mindestlohn-Parametern aus Abschnitt 7; Mehrkosten gehen in das
Preismodell. Die Karte des Zahnrads sagt das offen.

### 5.2 Branchenschicht

- **Daten:** Eurostat FIGARO (64 Wirtschaftszweige, 2010 bis 2024), zusammengefasst
  auf 20 Branchen. Der Zuschnitt hält auseinander, was unterschiedlich reagiert: Bau,
  Fahrzeugbau, Maschinenbau, Chemie, Energie, Lebensmittelhandel, Gastgewerbe,
  Finanzdienste, Wohnungswesen, öffentliche Dienste und weitere.
- **Mengen:** Die Endnachfrage des Makrokerns (Konsum, Investitionen, Bau, Staat,
  Exporte) wird über feste Anteile auf Branchen verteilt. Das Leontief-Mengenmodell
  liefert daraus Produktion, Wertschöpfung und Beschäftigung je Branche,
  einschließlich der Vorleistungsverflechtung.
- **Preise:** Das Leontief-Preismodell wälzt Kostenänderungen durch die
  Lieferketten: Löhne (mit Lohnkostenanteil der Branche), Importpreise, Energie,
  indirekte Steuern. Der Überwälzungsgrad je Branche ist ein Parameter.
- **Branchenspezifische Betroffenheit:** Anteil der Mindestlohnbeschäftigten,
  Mehrwertsteuersatz der Produkte (19, 7 oder 0 Prozent), Zinsabhängigkeit der
  Nachfrage.
- **Verwendungszwecke:** Zwischen Branchen und Haushalten liegt eine Schicht aus
  zwölf Konsumzwecken (Nahrung, Wohnen, Energie, Verkehr und weitere). Eine
  Brückenmatrix rechnet Branchenpreise samt Handelsspannen und Gütersteuern in
  Verbraucherpreise je Zweck um. Hier sitzen die Mehrwertsteuersätze.
- **Rückgabe:** Die Zweckpreise ergeben über die Warenkörbe der Einkommenszehntel
  (aus der Einkommens- und Verbrauchsstichprobe) eine eigene Inflationsrate je
  Zehntel.
- **Löhne und Preise:** Die Lohn-Preis-Überwälzung ergibt sich aus Lohnkostenanteil
  mal Überwälzungsgrad je Branche. Der Wert 0,3 aus Abschnitt 7 ist Zielgröße für
  die Kalibrierung, kein zweiter Parameter.

### 5.3 Haushaltsschicht

- **Datenbasis:** synthetische Zellen aus veröffentlichten Tabellen (Einkommens-
  und Verbrauchsstichprobe, Lohn- und Einkommensteuerstatistik, verteilungsbezogene
  Vermögensrechnung von Bundesbank und EZB). Mikrodaten aus SOEP oder EVS würden die
  Zellen verbessern, sind aber nicht nötig.
- **Abgrenzung:** Zehntel des bedarfsgewichteten Haushaltsnettoeinkommens, feste
  Zugehörigkeit. Innerhalb jeder Zelle wird eine Einkommensverteilung angesetzt,
  damit der gekrümmte Tarif richtig greift. Das oberste Zehntel ist dreigeteilt
  (90 bis 99 Prozent, 99 bis 99,9 Prozent, oberstes Tausendstel), sonst liefe der
  Hebel für den 45-Prozent-Satz leer.
- **Einheiten:** 10 Einkommenszehntel mal 6 Haushaltstypen (alleinstehend,
  alleinerziehend, Paar ohne Kind, Paar mit Kindern, jeweils erwerbstätig; Rentner;
  Transferbezieher). Jede Zelle hat Bruttoeinkommen nach Quelle, Arbeitsstunden,
  Vermögen und Warenkorb.
- **Rechtsstand 2026 als Funktion:** Einkommensteuertarif nach § 32a EStG
  (Grundfreibetrag 12.348 Euro, 42 Prozent ab 69.879 Euro, 45 Prozent ab
  277.826 Euro), Solidaritätszuschlag, Sozialbeiträge mit Bemessungsgrenzen
  (Kranken- und Pflegeversicherung 69.750 Euro, Renten- und
  Arbeitslosenversicherung 101.400 Euro; Rentenbeitrag 18,6 Prozent,
  Krankenversicherung 14,6 Prozent plus durchschnittlich 2,9 Prozent Zusatzbeitrag),
  Minijob- und Übergangsbereich, Ehegattensplitting, Kindergeld mit
  Günstigerprüfung gegen den Kinderfreibetrag, Bürgergeld (Regelsatz 563 Euro) mit
  Kosten der Unterkunft, Rentenbesteuerung, Abgeltungsteuer, Mehrwertsteuer über
  den Warenkorb. Wohngeld und Kinderzuschlag vereinfacht.
- **Fortschreibung:** Im Basisszenario wachsen alle Eurobeträge des Rechts
  (Tarifeckwerte, Freibeträge, Bemessungsgrenzen, Regelsätze, Mindestlohn) mit dem
  Lohnwachstum des Basispfads. In einem Szenario bleiben diese Pfade stehen:
  Zusätzliche Inflation erzeugt dann kalte Progression. Ein Schalter „Tarif auf
  Rädern“ gleicht sie aus. Die Zelleinkommen von 2024 werden auf 2026
  fortgeschrieben.
- **Ergebnis je Zelle:** Nettoeinkommen, Durchschnitts- und Grenzbelastung,
  Mehrwertsteuerlast, reales verfügbares Einkommen.
- **Verhalten:** Arbeitsangebot reagiert auf den Nettolohn mit Elastizitäten nach
  Haushaltstyp; Konsum mit der Konsumquote des Zehntels.

### 5.4 Kopplung

Je Quartal, bis zur Übereinstimmung wiederholt (in der Regel drei bis fünf Runden):

1. Makrokern rechnet mit dem verfügbaren Einkommen der Vorrunde.
2. Branchenschicht verteilt die Nachfrage, liefert Branchenpreise, -löhne und
   -beschäftigung.
3. Haushaltsschicht erhält Löhne, Beschäftigung und Preise, wendet das Steuerrecht
   an und gibt verfügbares Einkommen je Zehntel sowie Steuer- und Beitragsaufkommen
   zurück.
4. Abbruch, wenn sich Konsum und Aufkommen um weniger als 0,001 Prozent ändern.

Die Haushaltsschicht wird im Basisjahr auf die Summen der Volkswirtschaftlichen
Gesamtrechnungen skaliert: ein fester Faktor je Einkommensart und ein zweiter je
Steuerart, damit Einkommen und Aufkommen beide stimmen.

## 6. Hebel und Ausgaben

**Hebel der öffentlichen Fassung**

| Bereich | Hebel |
|---|---|
| Geldpolitik | Leitzins (Höhe, Dauer) |
| Arbeit | Mindestlohn |
| Einkommensteuer | Grundfreibetrag, Eckwerte und Sätze des Tarifs, Solidaritätszuschlag |
| Sozialabgaben | Beitragssätze je Zweig, Bemessungsgrenzen |
| Verbrauch | Mehrwertsteuer (Regel- und ermäßigter Satz), Energiesteuer |
| Unternehmen | Körperschaftsteuersatz, Gewerbesteuer-Hebesatz (Durchschnitt) |
| Transfers | Bürgergeld-Regelsatz, Kindergeld, Rentenniveau |
| Staatsausgaben | Staatskonsum, öffentliche Investitionen |
| Finanzierung | Schulden, Steuer oder Kürzung |

**Äußere Schocks** (nur private Fassung in der ersten Ausbaustufe): Weltnachfrage,
Energiepreis, Wechselkurs, Laufzeitprämie, Produktivität.

**Ausgaben:** BIP und Komponenten, Produktionslücke, Beschäftigung und
Arbeitslosigkeit, Löhne (brutto, netto, real), Verbraucherpreise gesamt und je
Zehntel, Zinsen je Art, Kreditvolumen je Art, Hauspreise, Staatseinnahmen je
Steuerart, Defizit und Schuldenstand, Sektorsalden, Produktion, Preise und
Beschäftigung je Branche, verfügbares Einkommen je Zehntel und Haushaltstyp,
Ungleichheitsmaß (Gini-Koeffizient).

## 7. Parameter

Jeder Parameter steht in einem Register mit: Zentralwert, Unter- und Obergrenze,
Quelle, Status, Sichtbarkeit in der öffentlichen Fassung. Status ist eines von:

- **geprüft:** in der Recherche gegen die Primärquelle gegengeprüft
- **entnommen:** aus einer Primärquelle, noch nicht gegengeprüft
- **Annahme:** übliche Größenordnung ohne geprüfte Quelle; vor Veröffentlichung zu
  belegen

| Parameter | Zentralwert | Band | Status | Quelle |
|---|---|---|---|---|
| Mindestlohn → Beschäftigung (reguläre Jobs) | 0 | 0 bis −0,1 | geprüft | [1][2] |
| Mindestlohn → Beschäftigung (Minijobs) | −0,2 | 0 bis −0,3 | geprüft, Band abgeleitet | [1][3] |
| Mindestlohn: Ausstrahlung auf höhere Löhne | bis 16 Euro bei 12 Euro | – | geprüft | [1] |
| Mindestlohn → Erzeugerpreise (Anteil der Mehrkosten) | 0,85 | 0,65 bis 0,9 | geprüft, Einzelstudie | [4] |
| Arbeitsangebot, Paare, Männer | 0,14 | 0,10 bis 0,20 | geprüft / entnommen | [5][6] |
| Arbeitsangebot, Paare, Frauen | 0,25 | 0,19 bis 0,31 | geprüft / entnommen | [5][6] |
| Arbeitsangebot, Alleinstehende | 0,20 | 0,14 bis 0,25 | geprüft / entnommen | [5][6] |
| Arbeitsnachfrage, gering qualifiziert | −1,05 | – | entnommen | [6] |
| Arbeitsnachfrage, mittel / hoch | −0,37 / −0,56 | – | entnommen | [6] |
| Mehrwertsteuer → Preise, Gebrauchsgüter | 0,96 | 0,9 bis 1,0 | geprüft | [7] |
| Mehrwertsteuer → Preise, Verbrauchsgüter | 0,76 | 0,7 bis 0,9 | geprüft | [7] |
| Gewerbesteuer → Löhne (Elastizität) | 0,39 | 0,15 bis 0,48 | geprüft | [8] |
| Kreditzins-Weitergabe, Unternehmen | 0,8 | 0,55 bis 0,9 | entnommen | [9][10] |
| Einlagenzins-Weitergabe, Tagesgeld / Termingeld | 0,1 / 0,8 | – | entnommen | [11] |
| Löhne → Preise (langfristig) | 0,3 | 0,1 bis 0,4 | entnommen | [12] |
| Lohn-Phillipskurve (Anspannung → Lohn) | 0,8 | 0,2 bis 1,0 | entnommen | [12] |
| Importe zu Inlandsnachfrage | 1,5 | 1,5 bis 1,6 | entnommen, Daten bis 2004 | [13] |
| Importgehalt Investitionen / Konsum | 0,50 / 0,25 | – | entnommen, Daten bis 2004 | [13] |
| Importe: Preiselastizität | −0,1 | −0,3 bis 0 | entnommen | [13] |
| Kurzfristige Konsumquote aus Zusatzeinkommen, unterstes / oberstes Fünftel | 0,6 / 0,4 | Abstand rund 0,2 | Annahme | [14] |
| Exporte: Preiselastizität | −0,6 | −0,3 bis −1,0 | Annahme | – |
| Okun-Koeffizient | 0,3 | 0,2 bis 0,4 | Annahme | – |
| Investitionen: Elastizität zu Nutzungskosten | −0,5 | −0,25 bis −1,0 | Annahme | – |
| Vermögenseffekt im Konsum | 0,03 | 0,01 bis 0,05 | Annahme | – |

Langfristig konsumiert jedes Zehntel den Anteil seines Einkommens, den die
Einkommens- und Verbrauchsstichprobe ausweist, skaliert auf die Sparquote der
Gesamtrechnungen. Parameter ohne Band erhalten ein Band von plus/minus 25 Prozent,
als Annahme markiert.

Parameter, die nicht direkt beobachtbar sind (Anpassungsgeschwindigkeiten), werden
so gewählt, dass das Modell die Referenzwerte in Abschnitt 9 trifft.

## 8. Rechnung

- **Basisszenario:** ein stilisierter gleichmäßiger Wachstumspfad mit den
  Strukturen und Quoten von 2024. Deutschland war 2024 nicht im Gleichgewicht;
  deshalb erhält jede Gleichung einen festen Korrekturterm, mit dem sie auf dem
  Pfad genau aufgeht. Ohne Hebelbewegung passiert dann nichts. Wirkungen hängen
  wegen der Nichtlinearität leicht vom Basispfad ab; das ist dokumentiert.
- **Ergebnis:** immer die Abweichung vom Basisszenario, in Prozent oder
  Prozentpunkten.
- **Lösung:** je Quartal Gauß-Seidel-Iteration über alle Gleichungen samt
  Kopplungsschleife, 40 Quartale.
- **Unsicherheitsband:** 200 Läufe mit zufällig aus den Bändern gezogenen
  Parametern (Dreiecksverteilung, unabhängig, fester Startwert); gezeigt werden
  Median sowie das 10. und 90. Perzentil. Instabile Ziehungen werden verworfen und
  gezählt. Die Anpassungsgeschwindigkeiten bleiben dabei fest; das Band zeigt also
  die Unsicherheit über die Stärke der Zusammenhänge, nicht über ihr Tempo. Die
  Läufe rechnen im Hintergrund nach, der Zentrallauf erscheint sofort.
- **Zerlegung:** Für jede Ausgabegröße lässt sich anzeigen, über welche Kanäle die
  Wirkung kommt. „Abgeschaltet“ heißt: Der Kanal bleibt auf seinem Basispfad. Die
  Beiträge addieren sich nicht genau; der Rest wird als Wechselwirkung gezeigt.
- **Finanzierungsregel im Detail:** Bei „über eine Steuer“ wählt man die Steuer;
  ihr Satz passt sich so an, dass die Schuldenquote binnen fünf Jahren zum
  Basispfad zurückkehrt. Die Sozialversicherung gleicht ihr Budget über den
  Beitragssatz aus, wahlweise über den Bundeszuschuss.
- **Leitzinspfad:** Der lange Zins sieht den angekündigten Leitzinspfad (Höhe und
  Dauer) vollständig voraus. Das bestimmt die Stärke der Zinswirkung wesentlich.

## 9. Prüfung

Stufen 1 bis 3 müssen bestehen, sonst wird nicht veröffentlicht. Stufe 4 ist die
einzige echte Gegenprobe, weil Stufe 3 zugleich Kalibrierziel ist; ein Verfehlen
dort blockiert nicht, wird aber in der öffentlichen Fassung ausgewiesen. Alle
Prüfungen laufen automatisch als Tests.

1. **Buchhaltung:** Alle Zeilen- und Spaltensummen der Transaktionsmatrix sind in
   jedem Quartal null (Toleranz 0,01 Euro je Million). Die nicht eigens modellierte
   letzte Gleichung ergibt sich von selbst.
2. **Steuerrecht:** Die Haushaltsschicht trifft für 200 Musterhaushalte die
   Ergebnisse von GETTSIM auf 1 Prozent des Nettoeinkommens; für Haushalte mit
   Wohngeld oder Kinderzuschlag auf 3 Prozent. Zusätzlich trifft das Aufkommen je
   Steuerart die amtliche Steuerschätzung für 2026 auf 5 Prozent.
3. **Referenzschocks des Bundesbank-Modells** (gleiche Abgrenzung: isoliert, ohne
   Wechselkurs; Toleranz: Abweichung höchstens ein Drittel des Referenzwerts):

   | Schock | BIP Jahr 1 bis 4 | Weitere |
   |---|---|---|
   | Staatskonsum +1 % des BIP | +1,03 / 1,15 / 1,11 / 1,05 % | Preise +0,53 % in Jahr 4 |
   | Indirekte Steuern +1 % des BIP | −0,48 % bis −0,76 % | Preise +1,18 % in Jahr 1 |
   | Zehnjahreszins +1 Punkt | −0,15 / −0,38 / −0,38 / −0,33 % | Wohnungsbau bis −1,78 % |
   | Kurzfristzins +1 Punkt | −0,02 % bis −0,11 % | Unternehmensinvestitionen −0,71 % |

   Die Schocks sind dauerhaft und isoliert; für die beiden Zinsschocks gibt es
   Testschalter, die den jeweils anderen Zins festhalten. Jahresabgrenzung und
   Preisindex werden aus dem Bundesbank-Papier [15] übernommen. Der Schock der
   indirekten Steuern ist dort ein Bündel aus Mehrwert- und Energiesteuer; die
   Überwälzung wird deshalb über das erste Jahr verteilt.

4. **Empirische Bänder:**
   - Leitzins +1 Punkt für ein Jahr, alle Kanäle an: größte BIP-Wirkung zwischen
     −0,3 und −1,0 Prozent nach rund zwei Jahren; Preisniveau zwischen −0,2 und
     −0,7 Prozent nach rund vier Jahren (EZB-Metaanalyse [9], von 0,25 auf
     1 Punkt hochgerechnet, mit und ohne Bereinigung um Publikationsverzerrung).
     Weil Rückwirkungen über die Partnerländer fehlen, ist ein Ergebnis am
     unteren Rand zu erwarten.
   - Mehrwertsteuersenkung 2020 (19 auf 16, 7 auf 5 Prozent, sechs Monate):
     Verbraucherpreise der betroffenen Güter −1,5 bis −2,4 Prozent [7].
   - Mindestlohn von 10,45 auf 12 Euro: Stundenlöhne insgesamt +3 bis +4 Prozent
     in den betroffenen Lohngruppen; Beschäftigung zwischen 0 und −150.000 [1][3].

## 10. Öffentliche und private Fassung

Beide nutzen dieselbe Rechenmaschine und dasselbe Parameterregister.

| | Öffentlich | Privat |
|---|---|---|
| Hebel | Politikhebel aus Abschnitt 6 | zusätzlich äußere Schocks |
| Parameter | Zentralwerte fest; „Annahmen ändern“ erlaubt Werte innerhalb der belegten Bänder | alle Parameter frei, auch außerhalb der Bänder |
| Szenarien | Link zum Teilen eines Szenarios | speichern, benennen, nebeneinander vergleichen |
| Erklärung | Klartext zu jedem Zahnrad, Quelle, Grenzen des Modells | zusätzlich Gleichung, Zwischengrößen, Kanalzerlegung |
| Export | Grafik | Zeitreihen als CSV |
| Zugang | frei | Anmeldung über Cloudflare Access |

Parameter mit Status „Annahme“ sind in der öffentlichen Fassung als solche markiert.

## 11. Oberfläche

```
+------------------+----------------------------------------------+
| HEBEL            |               RÄDERWERK                      |
|                  |    (Zins)---->(Kredit)---->(Bau)             |
| Leitzins   [-o-] |       |           \                          |
| Mindestlohn[-o-] |       v            v                         |
| MwSt       [-o-] |    (Wechselkurs) (Investition)-->(BIP)       |
| ESt-Tarif  [-o-] |                                  /   \       |
| ...              |              (Löhne)<--(Arbeit)<     (Preise)|
|                  |  Rad: Farbe = Richtung, Größe = Stärke       |
| Finanzierung:    +----------------------------------------------+
| (o) Schulden     | BIP          Preise        Arbeitslose       |
| ( ) Steuer       | ~~~/\~~~     ~~/~~~~       ~~~\__~~   10 J.  |
+------------------+----------------------------------------------+
| Branchen (Balken je Branche)  |  Einkommenszehntel (Balken 1-10)|
+-------------------------------+---------------------------------+
```

- Ein Klick auf ein Rad öffnet seine Karte: Was es ist, wovon es abhängt, Parameter
  mit Band und Quelle, Zeitverlauf.
- Ein Klick auf eine Verbindung zeigt Stärke und Verzögerung dieses Kanals.
- Ein Zeitregler spielt die zehn Jahre ab; das Räderwerk zeigt den Stand des
  gewählten Quartals.

## 12. Technik (Entscheidungen des Entwurfs, nicht des Auftraggebers)

- Rechenmaschine in TypeScript, ohne Abhängigkeit von der Oberfläche, im Browser
  und in Tests lauffähig.
- Gleichungen als Daten (Name, Formel, Parameter, Quelle), nicht als verstreuter
  Code. Daraus entstehen Rechnung, Räderwerk-Grafik und Erklärkarten.
- Datenaufbereitung als Python-Skripte, die aus GENESIS, FIGARO und Bundesbank eine
  Kalibrierungsdatei (JSON) erzeugen. Die Datei liegt versioniert im Projekt.
- Eigenes Repository; in diesem liegt nur das Konzept.

## 13. Ausbaustufen

Jede Stufe endet mit etwas, das läuft und geprüft ist.

1. **Makrokern** mit Buchhaltung, Hebeln Leitzins, Staatskonsum, indirekte Steuern;
   besteht Prüfstufen 1 und 3. Haushalte und Branchen sind hier noch durch
   Gesamtgleichungen vertreten; die Kalibrierung gegen Stufe 3 wird nach den Stufen
   2 und 3 wiederholt. Bedienung über eine schlichte Seite mit Reglern und
   Zeitreihen.
2. **Haushaltsschicht** mit Steuerrecht 2026 und Kopplung; besteht Prüfstufe 2.
   Hebel Einkommensteuer, Sozialabgaben, Transfers.
3. **Branchenschicht** mit Mengen- und Preismodell; Hebel Mindestlohn und
   Mehrwertsteuer in voller Tiefe; besteht Prüfstufe 4.
4. **Unsicherheitsbänder** und Kanalzerlegung.
5. **Räderwerk-Oberfläche** und öffentliche Fassung, auch auf dem Telefon bedienbar
   (dort Regler, Zeitreihen und Balken; das Räderwerk vereinfacht).
6. **Private Fassung** mit Szenarien, freien Parametern, Export: eigener Aufruf
   hinter Anmeldung, Szenarien im Browser gespeichert, als Datei ex- und
   importierbar.

## 14. Grenzen, die das Modell offen ausweist

- Das Modell ist nachfragegetrieben, wie das der Bundesbank. Steuersenkungen
  wirken deshalb vor allem über mehr Kaufkraft. Angebotswirkungen (mehr Arbeit,
  mehr Investitionen wegen besserer Anreize) kommen langsam und fallen klein aus.
  Wer starke Angebotswirkungen erwartet, findet sie hier nicht; die Parameter
  werden nicht so gedreht, dass sie entstehen.
- Verhaltensparameter sind nicht politikfest: Bei sehr großen Eingriffen ändern
  Menschen ihr Verhalten anders, als historische Elastizitäten nahelegen. Die
  öffentliche Fassung begrenzt die Hebel deshalb auf erprobte Bereiche und warnt
  außerhalb.
- Mehrere Schlüsselwerte sind in der Forschung umstritten oder alt
  (Arbeitsangebot 1998/2001, Importe bis 2004). Das Band zeigt das.
- Langfristiges Wachstum ist vorgegeben; Wirkungen von Steuern auf Innovation oder
  Abwanderung sind nicht abgebildet.
- Deutschland steht im Euroraum; Rückwirkungen über die Partnerländer fehlen.

## 15. Offen für den Bau

- Zuschnitt der 20 Branchen im Detail.
- Lagstruktur und Anpassungsgeschwindigkeiten je Gleichung (Ergebnis der
  Kalibrierung gegen Abschnitt 9).
- Belege für alle Parameter mit Status „Annahme“; bis dahin erscheinen sie in der
  öffentlichen Fassung als Annahme markiert.
- Funktionsform der geschachtelten Produktionsfunktion und Zuordnung der
  Qualifikationsstufen zu Zehnteln und Branchen.
- Wahl der Grafikbibliothek für das Räderwerk.

## Quellen

1. Mindestlohnkommission, Fünfter Bericht (2025): https://www.sozialpolitik-aktuell.de/files/sozialpolitik-aktuell/_Politikfelder/Einkommen-Armut/Dokumente/2025_06_Mindestlohnkommission_Bericht2025.pdf
2. Dustmann u. a. (2022), Quarterly Journal of Economics: https://econpapers.repec.org/RePEc:oup:qjecon:v:137:y:2022:i:1:p:267-328.
3. IAB-Kurzbericht 15/2025: https://doku.iab.de/kurzber/2025/kb2025-15.pdf
4. Link, CESifo Working Paper 7575: https://www.cesifo.org/DocDL/cesifo1_wp7575_0.pdf
5. Bargain, Orsini, Peichl, IZA DP 6735: https://docs.iza.org/dp6735.pdf
6. ZEW-EviSTA, ZEW Discussion Paper 22-026: https://ftp.zew.de/pub/zew-docs/dp/dp22026.pdf
7. ZEW-Gutachten Mehrwertsteuersenkung (2021): https://ftp.zew.de/pub/zew-docs/gutachten/ZEWBerichtVerbraucherpreisentwicklungnachSenkungMehrwertsteuer2021.pdf
8. Fuest, Peichl, Siegloch (2018), American Economic Review: https://www.aeaweb.org/content/file?id=6260
9. EZB Occasional Paper 377: https://www.ecb.europa.eu/pub/pdf/scpops/ecb.op377en.pdf
10. IWF, Euro Area Selected Issues (2024): https://www.imf.org/-/media/files/publications/cr/2024/english/1mltea2024002.pdf
11. EZB Economic Bulletin 8/2023, Kasten 8: https://www.ecb.europa.eu/pub/economic-bulletin/focus/2024/html/ecb.ebbox202308_08~09682c131a.en.html
12. Bundesbank Technical Paper 02/2024: https://www.bundesbank.de/resource/blob/914850/7e51bbe9f6f649f9f3fef4c321007b1e/mL/2024-02-technical-paper-data.pdf
13. Stirböck, Bundesbank-Diskussionspapier 39/2006: https://www.bundesbank.de/resource/blob/703364/c8e698d141197ced78e76e91ef550491/mL/2006-12-08-dkp-39-data.pdf
14. Behringer, Gechert, Vortrag AEA 2018: https://aeaweb.org/conference/2018/preliminary/powerpoint/h5RtkNNG
15. Bundesbank Technical Paper 01/2022 (BbkM-DE): https://www.bundesbank.de/resource/blob/888376/7495ae46eccc5fa1dcdfe29a461e0833/mL/2022-01-technical-paper-data.pdf
16. EZB Working Paper 2315 (ECB-BASE): https://www.ecb.europa.eu/pub/pdf/scpwps/ecb.wp2315~73e5b1c3cd.en.pdf
17. Gechert (2015), Oxford Economic Papers: https://econpapers.repec.org/RePEc:oup:oxecpp:v:67:y:2015:i:3:p:553-580.
18. Gechert, Paetz, Villanueva (2021), Journal of Monetary Economics: https://econpapers.repec.org/RePEc:eee:moneco:v:117:y:2021:i:c:p:571-584
19. GETTSIM: https://github.com/iza-institute-of-labor-economics/gettsim
20. Eurostat FIGARO: https://ec.europa.eu/eurostat/web/esa-supply-use-input-tables/database
21. Destatis GENESIS-Schnittstelle: https://www.destatis.de/DE/Service/OpenData/genesis-api-webservice-oberflaeche.html
22. Einkommensteuertarif 2026, § 32a EStG: https://www.gesetze-im-internet.de/estg/__32a.html
23. Rechengrößen der Sozialversicherung 2026: https://www.bundesregierung.de/breg-de/aktuelles/beitragsbemessungsgrenzen-2386514
24. Bürgergeld-Regelsätze 2026: https://www.bundesregierung.de/breg-de/aktuelles/nullrunde-buergergeld-2383676

## Nachtrag: Österreich (26. Dezember 2026)

Dieselbe Rechenmaschine läuft für zwei Länder. Alles Landesspezifische liegt in `raederwerk/src/land/`. Österreich hat eigene Daten, eigenes Steuer- und Sozialrecht (Stand 1. Juli 2026) und eigene Hebel wie Kommunalsteuer, FLAF, 13. und 14. Gehalt und Familienbonus. Vorbilder für die Anpassung sind Modellrechnungen der Nationalbank (Working Paper 132) und des Fiskalrats. Die Gegenfinanzierung zielt dort auf den Schuldenstand statt auf die Schuldenquote, weil Kürzungen das BIP so stark senken, dass eine Regel auf die Quote aufschaukelt.
