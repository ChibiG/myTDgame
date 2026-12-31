# Deadhold: Grundregeln und Levelplan

Diese Datei legt fest, wie Deadhold sich spielen soll und welche Level es geben wird. Sie gilt für alles Neue: Level, Türme, Gegner, Fähigkeiten und Upgrades. Wenn Spiel und Datei voneinander abweichen, wird eines von beiden angepasst.

**Fest (Vorgabe von Alex):**
- Kingdom Rush ist das Vorbild, auch beim Tempo des Fortschritts.
- Nichts darf zu mächtig sein.
- Am Ende gibt es mindestens 20 bis 30 Level.
- Jede der 11 Staffeln bekommt mindestens 2 bis 3 Karten mit den wichtigsten Ereignissen, Bossen, Minibossen und Besonderheiten.
- Es gibt ein Hauptspiel mit Staffel 1 bis 4.
- Negan ist die Belohnung nach dem Hauptspiel.

**Idee von Alex, hier so übernommen:** Später folgen DLCs zu Staffel 5–6, 7–8, 9–10 und 11.

**Vorschlag:** Alle Zahlen, die Auswahl der Ereignisse, erfundene Gegner und die Reihenfolge der Freischaltungen. Sie sind Startwerte und dürfen sich beim Testen ändern.

## 1. Umfang

Jede Staffel bekommt 3 Karten. Sie sind in der Reihenfolge der Serie durchnummeriert.

| Teil | Staffeln | Karten | Endgegner |
|---|---|---|---|
| **Hauptspiel** | 1–4 | 12 | Der Weichensteller in Endstation |
| DLC 1 | 5–6 | 6 | Negans Vorhut |
| DLC 2 | 7–8 | 6 | Negan |
| DLC 3 | 9–10 | 6 | Beta |
| DLC 4 | 11 | 3 | Commonwealth-Armee |
| **Gesamt** | 1–11 | **33** | |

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
- **Wellen:** 7–9 in Staffel 1, 10 in Staffel 2, 11–12 in Staffel 3 und 12–14 in Staffel 4.
- **Bosse:** Jede Staffel endet mit einem großen Boss. Alle paar Sekunden holt er sichtbar aus und legt Türme in der Nähe für 2,5 bis 3 Sekunden lahm. Unter der Hälfte seines Lebens wird er schneller. Der Governor kommt zusätzlich im Panzer auf Karte 11.
- **Minibosse:** Jede Karte ohne großen Boss hat einen Miniboss. Er hat etwa ein Drittel des Lebens eines Bosses, höchstens eine besondere Fähigkeit und legt keine Türme lahm.
- **Besonderheit:** Jede Karte hat ein eigenes Ereignis aus der Serie, das den Kampf verändert.
- **Schrott:** reicht nie für alle Bauplätze auf Höchststufe. Der Spieler muss sich entscheiden. Der Startschrott steigt mit jeder Karte (210 auf Karte 1 bis 880 auf Karte 12), dafür sind dort schon die ersten beiden Wellen größer und gemischter.
- **Plündern:** ist ein Risiko mit Belohnung und nie nötig, um zu gewinnen. Vor Welle 1 startet der Alarm erst, wenn der Held am Wrack steht. Nichts auf der Karte ist markiert, nur der Mauszeiger wird zum Beutel. Daneben steht überall dasselbe: „Inhalt unbekannt“ und wie viele Orte noch offen sind. Jede Karte hat sechs Orte, und an jedem kann alles passieren. Gewürfelt wird erst, wenn der Held fertig ist: 48 % Schrott mit Bonus (je 16 % Heilung, kürzere Abklingzeiten oder +25 % Feuerrate), 20 % ein paar Teile, 15 % nichts, 17 % nur Lärm. Die Schrottmenge hängt von der Karte ab (`lootScrap`), nicht vom Ort. Jede Suche ist laut: Schrott mit Bonus +30, Teile oder nichts +20, der reine Lärm +45. Wer innerhalb von 40 Sekunden weitersucht, macht jedes Mal 60 % des Grundwerts mehr Lärm. Drei schnelle Funde nacheinander rufen meist eine Zusatzherde.
- **Lärm:** Laute Türme füllen den Lärmpegel. Ab 50 % laufen alle Gegner 8 % schneller, ab 80 % 15 %, bei 100 % kommt eine Zusatzherde. Leise Türme machen dafür weniger Schaden.
- **Reichweite:** Stufe 1 deckt nur das nächste Straßenstück ab (130 bis 148). Jede Stufe gibt etwa 18 bis 24 dazu.
- **Verstärkung:** Die Späher kommen abwechselnd per Pickup, Motorrad, Pferd oder Hubschrauber. Alle brauchen gleich lang.
- **Start:** Der Knopf „Kampf starten“ unten startet Welle 1 und ruft später die nächste Welle früher. Der Totenkopf auf der Straße macht dasselbe. Wer früher ruft, bekommt Schrott, und alle Abklingzeiten sinken um die übersprungenen Sekunden, mindestens aber um 30 %.
- **Ziel:** Vor Welle 1 zeigen Pfeile den Weg der Beißer und ein Schild den Ort, den man beschützt. Beides verschwindet, sobald die ersten Beißer kommen, danach bleibt nur ein Ring am Boden. Verdeckte Nebenwege werden dabei nicht verraten.
- **Fairness:** Auf keiner Karte kommen Gegner überraschend von einer neuen Seite. Eine ganze Welle vorher zeigen Pfeile und ein Schild den neuen Weg, in der Pause davor sagt eine Meldung die Richtung an. Zwischen dem Öffnen und dem ersten Gegner liegen mindestens 12 Sekunden. Ein neuer Weg schleicht sich nie an der Verteidigung vorbei: Er ist mindestens 700 lang und führt an mindestens fünf Bauplätzen vorbei, von denen mindestens zwei auch den Hauptweg treffen. In jeder Pause sind außerdem die Seiteneingänge und Dachlöcher markiert, aus denen die nächste Welle kommt (`src/engine/sim/approach.js`).
- **Bedienung:** Ein Linksklick auf freie Fläche schickt den Helden sofort dorthin. Klickflächen folgen den Bildern (`src/engine/picking.js`).

## 4. Fortschritt

### Turmstufen

Im Vorbild gibt es im ersten Level nur Stufe 1, im zweiten Stufe 2 und erst im vierten Stufe 3. Die Türme der Stufe 4 kommen danach einzeln. Deadhold folgt dem gleichen Tempo.

| Karte | Höchste Turmstufe |
|---|---|
| 1 | Stufe 1 |
| 2–3 | Stufe 2 |
| 4–5 | Stufe 3 |
| 6 | dazu beide Spezialisierungen des Wachturms |
| 7 | dazu beide der Barrikade |
| 8 | dazu beide des Chemie-Postens |
| 9 | dazu beide der Fallen-Station |
| 10 | dazu beide des Schrott-Geschützes |
| 11–12 | alles frei, keine neuen Türme |

- Die Grenze gilt pro Karte. Auch wer Karte 1 später noch einmal spielt, baut dort nur Stufe 1.

### Helden

- Ein Held pro Level, Stufe 1 bis 10.
- Ein Held erreicht Stufe 10 frühestens gegen Ende von Staffel 4.
- Freischaltung: Rick ab Karte 1, Daryl ab Karte 3, Michonne ab Karte 7, Negan nach dem Sieg über das Hauptspiel.

### Werkstatt und Sterne

- Das Hauptspiel bringt höchstens 36 Sterne, 3 pro Karte.
- Der volle Ausbau der Werkstatt kostet 36 Sterne. Er ist also die Belohnung für 3 Sterne auf jeder Karte.
- Veteran und Apokalypse geben im fertigen Hauptspiel Medaillen statt zusätzlicher Sterne. So macht der schwere Modus nicht stärker.

## 5. Machtgrenzen

Diese Grenzen gelten auf „Normal“. „Schwerer Gegner“ meint den SWAT-Beißer als Maßstab.

| Bereich | Grenze |
|---|---|
| Napalm | höchstens 85 % des Lebens eines schweren Gegners pro Einsatz, normale Beißer sterben |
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

- Napalm allein nimmt einem laufenden SWAT-Beißer etwa 82 % und dem Juggernaut etwa 6 % seines Lebens (seit Issue 38, vorher 59 % und 4 %).
- Ein Späher-Trupp nimmt einem SWAT-Beißer in 22 Sekunden etwa 62 bis 74 %.
- Werkstatt und Heldentalente geben höchstens +30 % Schaden.
- Auf Stufe 10 mit allen Talenten töten Michonne und Negan einen SWAT-Beißer auch ohne Ultimate. Ein Ultimate kostet den Juggernaut dort 5 bis 8 % zusätzlich.

**Eine Balance-Änderung ist gut, wenn:**
- ab Karte 4 keine einzelne Turmart allein 3 Sterne schafft,
- jede Turmart in mindestens der Hälfte der Level sinnvoll ist,
- ein geübter Spieler „Normal“ ohne volle Werkstatt schafft.

## 6. Levelplan Hauptspiel

Alle 12 Karten sind in [PR 4](https://github.com/ChibiG/myTDgame/pull/4) gebaut. Fett markiert sind die drei ursprünglichen Karten. Die neu gebauten Orte und Figuren haben im Spiel eigene Namen. Welches Ereignis der Serie Pate steht, zeigt diese Liste:

- **Karte 3:** das CDC
- **Karte 5:** Randalls Bande mit Dave und Tony
- **Karte 8 und 9:** Woodbury, Merle und der Governor zu Fuß
- **Karte 10:** der Supermarkt Big Spot
- **Karte 12:** Terminus und Gareth

### Staffel 1: Atlanta

| Nr. | Karte und Ereignis | Besonderheit | Boss oder Miniboss | Neu für den Spieler | Neue Gegner |
|---|---|---|---|---|---|
| 1 | Atlanta, Innenstadt: Rick sitzt in der Falle | Der Panzer kann einmal feuern | Miniboss: Panzer-Soldat | Wachturm, Barrikade, Späher | Beißer, Krabbler |
| 2 | Lager am Steinbruch: Überfall auf die Zelte | Nacht, wenig Sicht außerhalb des Lagers | Miniboss: Lager-Koloss | Turmstufe 2, Schrott-Geschütz | Läufer |
| 3 | Seuchenzentrum: die Selbstzerstörung | Countdown in der letzten Welle | **Boss: Juggernaut** | Chemie-Posten, Daryl | SWAT-Beißer |

### Staffel 2: Hershels Farm

| Nr. | Karte und Ereignis | Besonderheit | Boss oder Miniboss | Neu für den Spieler | Neue Gegner |
|---|---|---|---|---|---|
| 4 | **Highway 85**: die Herde auf der Autobahn | Bei wenig Lärm zieht ein Teil der Herde vorbei | Miniboss: Trucker | Turmstufe 3, Fallen-Station | Aufgeblähter |
| 5 | Kleinstadt, Rosies Bar: bewaffnete Plünderer | Schützen gehen in Deckung | Miniboss: Rolf und Kalle Voss | Napalm | Plünderer |
| 6 | **Hershels Farm**: die Scheune und der Untergang der Farm | Ab Welle 6 kommen Beißer auch von rechts unten und laufen über die Kreuzung zum Farmhaus | Miniboss: Brunnen-Beißer, **Boss: Scheunen-Alpha** | Armbrust-Nest, .50-Cal | keine |

### Staffel 3: Gefängnis und Eichenwall

| Nr. | Karte und Ereignis | Besonderheit | Boss oder Miniboss | Neu für den Spieler | Neue Gegner |
|---|---|---|---|---|---|
| 7 | Zellenblock: das Gefängnis erobern | Zellentüren öffnen neue Wege | Miniboss: Riot-Wärter | Riot-Schildwall, Plünderer-Trupp, Michonne | Häftling |
| 8 | Eichenwall: Kampf in der Arena | Arena in der Mitte, ab Welle 5 laufen ihre Beißer über die Südstraße zum Tor | Miniboss: Arena-Beißer | Flammenwerfer, Säure-Labor | Wall-Schütze |
| 9 | Sturm auf das Außenfeld: Eichenwall greift an | Sirenen locken Beißer an | Miniboss: Die Klinge, **Boss: Oberst Harrow** | Generator-Schocker, Ködermast | keine |

### Staffel 4: Der Fall des Gefängnisses

| Nr. | Karte und Ereignis | Besonderheit | Boss oder Miniboss | Neu für den Spieler | Neue Gegner |
|---|---|---|---|---|---|
| 10 | Supermarkt Mega-Kauf: das Dach bricht ein | Beißer fallen durch das Dach | Miniboss: Dachstürzer | Minigun-Nest, Rohrbomben-Mörser | keine |
| 11 | **Gefängnishof**: der letzte Angriff des Governors | Der Panzer reißt den Zaun ein | Miniboss: Riot-Wärter, **Boss: der Governor im Panzer** | nichts | Grippe-Beißer |
| 12 | Endstation, Güterbahnhof: die Falle | Lautsprecher und Scharfschützen auf den Dächern | **Boss: Der Weichensteller** | nichts, danach Negan als Held | Gleisjäger |

Beide Spezialisierungen einer Turmart zählen als **eine** Neuerung, weil der Spieler zwischen ihnen wählt.

## 7. DLCs

Jeder DLC bringt **eine** neue Spielmechanik, neue Gegner und höchstens einen neuen Helden. Er macht die Türme nicht stärker als im Hauptspiel.

### DLC 1: Alexandria (Staffel 5–6)

Neu: Mauern, die man reparieren kann. Held: Carol.

| Nr. | Staffel | Karte und Ereignis | Boss oder Miniboss |
|---|---|---|---|
| 13 | 5 | Gabriels Kirche: die letzten Jäger aus Terminus | Miniboss: Jäger-Anführer |
| 14 | 5 | Grady-Krankenhaus in Atlanta: Beth befreien | Miniboss: Dawn |
| 15 | 5 | Konservenfabrik: die Falle der Wölfe | Boss: Anführer der Wölfe |
| 16 | 6 | Steinbruch: die riesige Herde umlenken | Miniboss: Herdenführer |
| 17 | 6 | Alexandria: die Mauer fällt, Kampf bei Nacht | Boss: Alexandria-Koloss |
| 18 | 6 | Außenposten der Saviors | Boss: Negans Vorhut |

### DLC 2: Krieg gegen Negan (Staffel 7–8)

Neu: Vorposten, die man zurückerobert. Held: Maggie.

| Nr. | Staffel | Karte und Ereignis | Boss oder Miniboss |
|---|---|---|---|
| 19 | 7 | Königreich: Ezekiel und Tigerin Shiva helfen | Miniboss: Savior-Eintreiber |
| 20 | 7 | Oceanside: Kampf am Strand | Miniboss: Wasser-Beißer |
| 21 | 7 | Müllhalde: Ricks Prüfung | Boss: Winslow, der Stachel-Beißer |
| 22 | 8 | Sanctuary: Belagerung mit einer Herde | Miniboss: Savior-Leutnant |
| 23 | 8 | Hilltop: Angriff bei Nacht | Boss: Simon |
| 24 | 8 | Die letzte Schlacht | Boss: Negan |

Auf Karte 24 ist Negan der Gegner. Dort kann man ihn nicht als Helden wählen.

### DLC 3: Die Flüsterer (Staffel 9–10)

Neu: getarnte Gegner in der Herde. Held: Ezekiel.

| Nr. | Staffel | Karte und Ereignis | Boss oder Miniboss |
|---|---|---|---|
| 25 | 9 | Die Brücke: Ricks letzter Kampf | Miniboss: Brücken-Herde |
| 26 | 9 | Friedhof: die ersten Flüsterer | Miniboss: Flüsterer-Späher |
| 27 | 9 | Königreich: Jahrmarkt und Schneesturm | Boss: Beta, er entkommt |
| 28 | 10 | Höhle der Flüsterer | Miniboss: Höhlen-Beißer |
| 29 | 10 | Hilltop in Flammen | Boss: Alpha |
| 30 | 10 | Der Turm: die letzte Herde | Boss: Beta |

### DLC 4: Commonwealth (Staffel 11)

Neu: Türme aus Hauptspiel und DLCs frei mischen. Kein neuer Held, großes Finale.

| Nr. | Staffel | Karte und Ereignis | Boss oder Miniboss |
|---|---|---|---|
| 31 | 11 | Meridian: die Reaper | Boss: Pope |
| 32 | 11 | Commonwealth: der Aufstand | Miniboss: Lance Hornsby |
| 33 | 11 | Letzter Kampf: die Herde in der Stadt | Boss: Commonwealth-Armee |

## 8. Reihenfolge beim Bauen

1. Regeln und Balance auf den drei vorhandenen Karten zum Laufen bringen.
2. Die neun neuen Karten für Staffel 1 bis 4 bauen (PR 4).
3. Jede Staffel nach dem Bau spielen und nachbessern.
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
