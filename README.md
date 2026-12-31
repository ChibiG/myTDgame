# DEADHOLD – Zombie Apocalypse Tower Defense

Ein Tower-Defense-Spiel im Stil von *Kingdom Rush* im Universum von *The Walking Dead* – komplett lokal auf Windows 11 spielbar.

## Starten auf Windows 11
- **Am einfachsten:** [Deadhold.html herunterladen](https://github.com/ChibiG/myTDgame/releases/latest/download/Deadhold.html) und doppelklicken. Alle Versionen stehen unter [Releases](https://github.com/ChibiG/myTDgame/releases).
- **Aus dem Quellcode:** Doppelklick auf **`Start_Deadhold.bat`** oder direkt auf **`index.html`** (läuft komplett offline in Chrome/Edge ohne Server!).
- Du brauchst keine Installation und kein Internet. Beim Quellcode müssen alle Dateien im selben Ordner bleiben.

## Speichern
- Das Spiel speichert automatisch im Browser: Sterne, Upgrades, Helden-Level, Toneinstellungen und den laufenden Kampf (alle 5 Sekunden und beim Schließen).
- Auf der Weltkarte erscheint **„Zurück in den Kampf“**, solange ein Kampf läuft, auch in der Werkstatt.
- Unter **„Spielstand“** kannst du eine Sicherungsdatei herunterladen und wieder laden, zum Beispiel in einem anderen Browser. Wer die Browserdaten löscht, löscht auch den Spielstand.

## Entwicklung
- **Grundregeln und Levelplan:** [docs/SPIELREGELN.md](docs/SPIELREGELN.md)
- **Tests:** `npm test` (braucht nur Node.js)
- **Release:** Jede Änderung am Spiel, die auf `main` landet, wird automatisch zu einem neuen Release. `npm run build` baut dieselbe Datei lokal nach `dist/Deadhold.html`.
- **Lokaler Server (optional):** `npm start`
- **Aufbau:** Spielwerte in `src/data`, Regeln in `src/engine/sim`, Zeichnen in `src/engine/draw`, Oberfläche in `src/ui`. Neue Dateien müssen in `index.html` eingetragen werden; die Tests laden dieselbe Liste.

## Enthaltene Features
- **Weltkarte als Hauptmenü** mit 12 Karten, drei je Staffel. Ein Level bekommt mit `place` seinen Platz, die Straße und alle Freischaltungen stehen in `src/data/world.js`.
- **12 Karten mit eigener Besonderheit** (Wege, Wellen und Besonderheiten in `src/data/levels.js` und `src/data/campaign.js`, Regeln dazu in `src/engine/sim/events.js`):

| Nr. | Karte | Boss oder Miniboss | Besonderheit |
|---|---|---|---|
| 1 | Atlanta – Innenstadt | Panzer-Soldat | Panzer mit einer letzten Granate |
| 2 | Lager am Steinbruch | Lager-Koloss | Nacht: weniger Reichweite abseits der Feuer |
| 3 | Seuchenzentrum | **Juggernaut** | Selbstzerstörung in der letzten Welle |
| 4 | Highway 85 | Trucker | Herde, die bei wenig Lärm vorbeizieht |
| 5 | Kleinstadt – Rosies Bar | Rolf und Kalle Voss | Schützen nutzen Deckung |
| 6 | Hershels Farm | Brunnen-Beißer, **Scheunen-Alpha** | Beißer kommen auch von rechts unten und laufen über die Kreuzung zum Farmhaus |
| 7 | Gefängnis – Zellenblock | Riot-Wärter | Zwei Türen öffnen neue Wege |
| 8 | Eichenwall – Die Arena | Arena-Beißer | Arena öffnet sich mitten auf der Karte |
| 9 | Sturm auf das Außenfeld | Die Klinge, **Oberst Harrow** | Sirenen treiben den Lärm hoch |
| 10 | Supermarkt Mega-Kauf | Dachstürzer | Beißer fallen durch das Dach |
| 11 | West Georgia Gefängnishof | Riot-Wärter, **Der Governor im Panzer** | Panzer reißt den Zaun ein |
| 12 | Endstation – Güterbahnhof | **Der Weichensteller** | Scharfschützen und Lautsprecher |

- **Freischaltung Schritt für Schritt:** Geschütz ab Karte 2, Chemie und Daryl ab 3, Fallen ab 4, Napalm ab 5, Michonne ab 7, Spezialisierungen von Karte 6 bis 10, Negan nach Karte 12.
- **Sterne:** 3 je Karte, zusammen genau der Preis der ganzen Werkstatt. Veteran und Apokalypse geben eine Medaille.
- **15 Türme (5 Basis-Türme Lv 1–3 + 10 Stufe-4-Spezialisierungen):**
  - **Wachturm** → *Armbrust-Nest (0 Lärm)* / *.50-Cal Scharfschütze*
  - **Barrikaden-Posten** (mit Wegpunkt für die Kämpfer) → *Riot-Schildwall (infektionsimmun)* / *Plünderer-Trupp (+Schrott)*
  - **Feuer- & Chemie-Posten** *(ignoriert Rüstung!)* → *Flammenwerfer-Bunker* / *Säure-Labor (0 Lärm)*
  - **Schrott-Geschütz** → *Minigun-Nest* / *Rohrbomben-Mörser*
  - **Fallen- & Köder-Station** → *Generator-Schocker (Tesla-Kettenblitz)* / *Lautsprecher-Ködermast (absorbiert 52% Lärm!)*
- **4 spielbare Walking-Dead-Helden mit eigenen Comic-Porträts & dauerhaftem Leveln (Stufe 1–10):**
  - **Rick Grimes** (Colt Python, Rote-Griff-Machete, Anführer-Aura, *Hold the Line!*)
  - **Daryl Dixon** (Lautlose Armbrust, treuer Hund *Dog* als Blocker, *Spreng-Bolzen!*)
  - **Michonne** (Katana-Flächenhiebe, hohes Tempo & Ausweichen, *Klingensturm!*)
  - **Negan** (*Lucille*, Rüstungsbruch & Homerun-Rückstoß, *Lucille Smash!*)
- **Survival-Extras:** Lärm- & Herden-System (*Noise Meter*: ab 50 % und 80 % laufen alle Gegner schneller, bei 100 % kommt eine Zusatz-Herde), aktives Plündern (*Scavenging*, der Alarm vor Welle 1 startet erst am Wrack; nichts ist markiert, nur der Mauszeiger wird zum Beutel), „We Are All Infected“, 2 globale Skills (*Späher-Trupp* & *Napalm-Schlag*) und die **Werkstatt** (6 globale Upgrade-Zweige, kostenlos zurücksetzbar).

## Steuerung (Windows 11)
- **Linksklick:** Bauplatz, Turm (5-Turm-Ringmenü) oder Wrack zum Plündern. Überall sonst läuft der Held sofort hin
- **Rechtsklick:** Aktiven Zielmodus abbrechen **oder** Held direkt dorthin bewegen
- **`1`** Held • **`Q`** Helden-Ultimate • **`2`** Späher-Trupp • **`3`** Napalm-Schlag
- **Totenkopf auf der Karte:** Welle starten oder früher rufen (Früh-Bonus & -30% Cooldown!)
- **`Leertaste`** Pause • **`Tab`** 1x/2x Tempo • **`M`** Ton aus, 🔊 öffnet die Lautstärke (10-%-Schritte) • **`H`** Handbuch • **`F1`** Dev-Tools
