# Deadhold: Grundregeln und Levelplan

Diese Datei legt fest, wie Deadhold sich spielen soll und welche Level es geben wird. Sie gilt für alles Neue: Level, Türme, Gegner, Fähigkeiten und Upgrades. Wenn Spiel und Datei voneinander abweichen, wird eines von beiden angepasst.

**Fest (Vorgabe von Alex):**
- Kingdom Rush ist das Vorbild, auch beim Tempo des Fortschritts.
- Nichts darf zu mächtig sein.
- Am Ende gibt es mindestens 20 bis 30 Level.
- Es gibt ein Hauptspiel.

**Idee von Alex, hier so übernommen:** Das Hauptspiel erzählt Staffel 1 bis 4 von The Walking Dead. Später folgen DLCs zu Staffel 5–6, 7–8, 9–10 und 11.

**Vorschlag:** Alle Zahlen, die Levelnamen und die Reihenfolge der Freischaltungen. Sie sind Startwerte und dürfen sich beim Testen ändern.

## 1. Umfang

| Teil | Staffeln | Level | Endgegner |
|---|---|---|---|
| **Hauptspiel** | 1–4 | 20 (5 je Staffel) | Der Governor im Panzer |
| DLC 1 | 5–6 | 4 | Die große Herde von Alexandria |
| DLC 2 | 7–8 | 4 | Negan |
| DLC 3 | 9–10 | 4 | Beta |
| DLC 4 | 11 | 3 | Commonwealth-Armee |
| **Gesamt** | 1–11 | **35** | |

- Das Hauptspiel ist ohne DLC vollständig und hat ein richtiges Ende.
- Ein DLC beginnt erst, wenn das Hauptspiel fertig und getestet ist.

## 2. Grundregeln

1. **Wenig Neues auf einmal.** Ab Level 2 bringt jedes Level höchstens zwei neue Möglichkeiten für den Spieler und höchstens eine neue Gegnerart.
2. **Erst lernen, dann kombinieren.** Neues taucht zuerst allein auf und wird später mit Bekanntem gemischt.
3. **Kein Alleskönner.** Jeder Turm hat eine klare Stärke und eine klare Schwäche.
4. **Fähigkeiten helfen, Türme gewinnen.** Fähigkeiten und Helden retten eine brenzlige Stelle. Sie ersetzen keine Verteidigung.
5. **Jeder Verlust ist verständlich.** Der Spieler sieht vorher, welche Gegner kommen und über welchen Weg.
6. **Kein Pflicht-Grinden.** Jedes Level ist auf „Normal“ mit den bis dahin verdienten Sternen schaffbar.
7. **Die Serie gibt den Rahmen.** Orte und Gegner passen zur Staffel. Für den Spielspaß darf die Handlung vereinfacht werden.
8. **Klare deutsche Begriffe.** Es heißt „Leben“ statt „Zaun“ und „Wegpunkt“ statt „Rally“.

## 3. Ablauf eines Levels

- **Leben:** 18 auf „Normal“. Normale Gegner kosten 1 Leben, schwere 2, Bosse 6 bis 10.
- **Sterne:** 3 Sterne ab 85 % der Leben, 2 ab 45 %, sonst 1.
- **Wellen:** 6–8 in Staffel 1, 8–10 in Staffel 2, 10–12 in Staffel 3 und 12–15 in Staffel 4.
- **Bosse:** nur am Ende einer Staffel. So bleibt jeder Boss etwas Besonderes.
- **Schrott:** reicht nie für alle Bauplätze auf Höchststufe. Der Spieler muss sich entscheiden.
- **Plündern:** ist ein Risiko mit Belohnung und nie nötig, um zu gewinnen. Vor Welle 1 startet der Alarm erst, wenn der Held am Wrack steht.
- **Lärm:** Laute Türme locken Zusatzherden an. Leise Türme machen dafür weniger Schaden.

## 4. Fortschritt

### Turmstufen

Im Vorbild gibt es im ersten Level nur Stufe 1, im zweiten Stufe 2 und erst im vierten Stufe 3. Die Türme der Stufe 4 kommen danach einzeln, verteilt bis Level 10. Deadhold übernimmt das und streckt es auf 20 Level.

| Level | Höchste Turmstufe |
|---|---|
| 1 | Stufe 1 |
| 2–3 | Stufe 2 |
| 4–5 | Stufe 3 |
| 6–10 | dazu je Level **eine** Spezialisierung, eine pro Turmart |
| 11–15 | dazu je Level die **zweite** Spezialisierung jeder Turmart |
| 16–20 | alles frei, keine neuen Türme |

- Die Grenze gilt pro Level. Auch wer Level 1 später noch einmal spielt, baut dort nur Stufe 1.
- **Übergang, solange es nur drei Karten gibt:** Highway 85 bis Stufe 2, Hershels Farm bis Stufe 3, Gefängnishof bis Stufe 4. Im Code ist das der Wert `maxTowerTier` am Level.

### Helden

- Ein Held pro Level, Stufe 1 bis 10.
- Ein Held erreicht Stufe 10 frühestens gegen Ende von Staffel 4.
- Freischaltung: Rick ab Level 1, Daryl ab Level 4, Michonne ab Level 11, Negan nach dem Sieg über das Hauptspiel.
- **Übergang:** Bis alle 20 Level da sind, bleiben alle vier Helden von Anfang an spielbar.

### Werkstatt und Sterne

- Das Hauptspiel bringt höchstens 60 Sterne, 3 pro Level.
- Der volle Ausbau der Werkstatt kostet rund 54 Sterne. Er ist also erst kurz vor Schluss möglich.
- Veteran und Apokalypse geben im fertigen Hauptspiel Medaillen statt zusätzlicher Sterne. So macht der schwere Modus nicht stärker.
- **Übergang:** Die Werkstatt kostet 36 Sterne. Drei Karten bringen mit den Bonus-Sternen für Veteran und Apokalypse höchstens 24. Der volle Ausbau geht also erst mit weiteren Leveln.

## 5. Machtgrenzen

Diese Grenzen gelten auf „Normal“. „Schwerer Gegner“ meint den SWAT-Beißer als Maßstab.

| Bereich | Grenze |
|---|---|
| Napalm | höchstens 60 % des Lebens eines schweren Gegners pro Einsatz |
| Späher-Trupp | hält auf, tötet aber keinen schweren Gegner allein |
| Helden-Ultimate, Held auf Stufe 1 | tötet keinen schweren Gegner in 6 Sekunden, auch nicht zusammen mit normalen Angriffen |
| Napalm oder Ultimate gegen Boss | höchstens 10 % seines Lebens zusätzlich zu den normalen Angriffen |
| Held allein | hält Welle 1 auf, verliert aber spätestens Welle 3 |
| Werkstatt | höchstens +30 % je Wert bei vollem Ausbau |
| Heldentalent | höchstens +30 % je Wert bei vollem Ausbau |
| Verlangsamung | höchstens 50 %, Bosse höchstens 25 % |
| Betäubung | höchstens 2 Sekunden, Bosse höchstens 0,5 Sekunden |
| Sofort-Tod | nie gegen Bosse |

**Stand vom 27.12.2026 mit den abgeschwächten Werten aus [PR 3](https://github.com/ChibiG/myTDgame/pull/3)** (ein einzelner SWAT-Beißer mit 420 Leben, 6 Sekunden Kontakt, Held auf Stufe 1):

| Einsatz | ohne Ultimate | mit Ultimate |
|---|---|---|
| Rick | −32 % | −50 % |
| Daryl | −37 % | −65 % |
| Michonne | −55 % | −88 % |
| Negan | −67 % | −86 % |

- Napalm allein nimmt einem SWAT-Beißer 45 % und dem Juggernaut 5 % seines Lebens. Vorher starb der SWAT-Beißer nach 3,3 Sekunden.
- Ein Späher-Trupp nimmt einem SWAT-Beißer in 22 Sekunden etwa 62 bis 74 %.
- Werkstatt und Heldentalente geben höchstens +30 % Schaden.
- Auf Stufe 10 mit allen Talenten töten Michonne und Negan einen SWAT-Beißer auch ohne Ultimate. Ein Ultimate kostet den Juggernaut dort 5 bis 8 % zusätzlich.

**Eine Balance-Änderung ist gut, wenn:**
- ab Level 4 keine einzelne Turmart allein 3 Sterne schafft,
- jede Turmart in mindestens der Hälfte der Level sinnvoll ist,
- ein geübter Spieler „Normal“ ohne volle Werkstatt schafft.

## 6. Levelplan Hauptspiel

Fett markiert sind die drei Karten, die es schon gibt.

### Staffel 1: Atlanta

| Nr. | Level | Neu für den Spieler | Neue Gegner |
|---|---|---|---|
| 1 | **Highway 85** | Wachturm, Barrikade, Späher-Trupp | Beißer |
| 2 | Atlanta, Innenstadt | Turmstufe 2, Schrott-Geschütz mit Lärm | Krabbler |
| 3 | Kaufhaus-Dach | Chemie-Posten, Plündern | Läufer |
| 4 | Lager am Steinbruch | Turmstufe 3, Daryl | SWAT-Beißer |
| 5 | Seuchenzentrum CDC | Fallen-Station, Napalm | Boss: Juggernaut |

### Staffel 2: Hershels Farm

| Nr. | Level | Neu für den Spieler | Neue Gegner |
|---|---|---|---|
| 6 | Wald und Kirche | Armbrust-Nest, versteckte Nebenwege | keine, Atempause |
| 7 | High School | Flammenwerfer-Bunker | Aufgeblähter |
| 8 | Brunnen und Weide | Riot-Schildwall | Schlamm-Beißer |
| 9 | Bar in der Stadt | Rohrbomben-Mörser | Plünderer (Menschen, schießen) |
| 10 | **Hershels Farm** | Generator-Schocker | Boss: Scheunen-Alpha |

### Staffel 3: Gefängnis und Woodbury

| Nr. | Level | Neu für den Spieler | Neue Gegner |
|---|---|---|---|
| 11 | Gefängnis, Außenhof | .50-Cal-Scharfschütze, Michonne | keine, viele SWAT-Beißer |
| 12 | Zellenblock und Keller | Säure-Labor | Häftling |
| 13 | Mauer von Woodbury | Plünderer-Trupp | Woodbury-Schütze |
| 14 | King County | Minigun-Nest | keine, Atempause mit vielen Fallen |
| 15 | Angriff auf das Tor | Lautsprecher-Ködermast | Boss: Woodburys MG-Wagen |

### Staffel 4: Der Fall des Gefängnisses

| Nr. | Level | Besonderheit | Neue Gegner |
|---|---|---|---|
| 16 | Supermarkt Big Spot | Beißer brechen durch das Dach | keine |
| 17 | Quarantäneblock | Verteidiger stecken sich leichter an | Grippe-Beißer |
| 18 | Tierklinik | wenig Schrott, Plündern lohnt sich mehr | keine |
| 19 | Der Zaun gibt nach | drei Wege, die nacheinander aufgehen | keine |
| 20 | **Gefängnishof** | alles aus dem Hauptspiel | Boss: der Governor im Panzer |

Nach Level 20 führt der Abspann nach Terminus. Dort beginnt DLC 1.

**Damit die vorhandenen Karten in den Plan passen:**
- Highway 85 bekommt 7 statt 10 Wellen und verliert seinen Boss. Der Juggernaut wandert in Level 5.
- „Savior-Plünderer“ heißen im Hauptspiel nur „Plünderer“. Die Saviors kommen erst in DLC 2.
- Flüsterer verschwinden von Farm und Gefängnishof. Sie kommen erst in DLC 3.
- Die „Alexandria-Werkstatt“ heißt im Hauptspiel nur „Werkstatt“.

Das passiert erst, wenn die neuen Level da sind. Bis dahin bleiben die drei Karten abwechslungsreich, wie sie sind.

## 7. DLCs

Jeder DLC bringt **eine** neue Spielmechanik, einen Helden, zwei bis drei Gegner und einen Boss. Er macht die Türme nicht stärker als im Hauptspiel.

| DLC | Level | Neue Mechanik | Neuer Held |
|---|---|---|---|
| 1 (Staffel 5–6) | Terminus, Grady-Krankenhaus, Mauer von Alexandria, Nacht der Herde | Mauern, die man reparieren kann | Carol |
| 2 (Staffel 7–8) | Hilltop, Königreich, Müllhalde, Hauptquartier der Saviors | Vorposten, die man zurückerobert | Maggie |
| 3 (Staffel 9–10) | Die Brücke, Grenze der Flüsterer, Hilltop in Flammen, der Turm | Getarnte Gegner in der Herde | Ezekiel |
| 4 (Staffel 11) | Meridian, Commonwealth, letzter Kampf | Türme aus Hauptspiel und DLCs frei mischen | keiner, Finale |

Im letzten Level von DLC 2 ist Negan der Gegner. Dort kann man ihn nicht als Helden wählen.

## 8. Reihenfolge beim Bauen

1. Regeln und Balance auf den drei vorhandenen Karten zum Laufen bringen.
2. Staffel 1 komplett bauen und spielen (Level 2–5).
3. Danach Staffel 2, 3 und 4, jeweils komplett mit Test.
4. Hauptspiel als Ganzes durchspielen und nachbessern.
5. Erst dann DLC 1.

**Ein Level ist fertig, wenn:**
- Karte, Wege, Bauplätze, Wellen und Weltkarten-Punkt da sind,
- es auf „Normal“ gewinnbar ist und auf „Apokalypse“ nicht von allein gewonnen wird,
- nicht mehr Neues vorkommt, als Grundregel 1 erlaubt,
- die automatischen Tests grün sind,
- Alex es einmal gespielt hat.

## Quellen zum Vorbild

- [Leveldesign der Kampagne von Kingdom Rush](https://www.gamedeveloper.com/design/kingdom-rush---the-wonderful-campaign-level-design)
- [Southport, das erste Level](https://kingdomrushtd.fandom.com/wiki/Southport)
- [Sterne und Upgrades in Kingdom Rush](https://kingdomrushtd.fandom.com/wiki/Upgrades)
- [Staffelübersicht von The Walking Dead](https://en.wikipedia.org/wiki/The_Walking_Dead_(TV_series))
