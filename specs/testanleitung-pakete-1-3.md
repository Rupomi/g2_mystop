# Testanleitung: Pakete 1 bis 3

Dieser Branch ändert, was Brille und Handy während einer Fahrt zeigen, und räumt die Handy-Seite auf. Was und warum steht in den drei Specs: [Paket 1](paket-1-sicher-aussteigen.md), [Paket 2](paket-2-sehen-ob-es-klappt.md), [Paket 3](paket-3-handy-aufraeumen.md). Die Specs verweisen auf ein Design-Canvas und auf Inspirationsbilder. Beides liegt nicht im Repo.

Der Branch enthält auch das Upgrade auf TypeScript 7, Vite 8 und Vitest 5 und das Skript `npm run check`. Nach dem Auschecken deshalb zuerst `npm install`.

## Stand

- `npm run check` ist grün, 121 Tests.
- Gesehen ist alles nur im Simulator. Auf der Brille ist nichts geprüft.
- Die Demo sendet nichts an Transitous.

## 1. Am Rechner

```
npm install
npm run check
npm run dev
```

Der Dev-Server läuft auf Port 5186. Jeder Zustand hat eine Adresse. Im Browser zeigt die Seite das Handy und darunter das Band der Brille. Im Simulator kommt die Brille dazu:

```
npx evenhub-simulator "http://localhost:5186/?demo=1&link&scr=ride&at=07:44" --automation-port 9899
```

`&link` hält jeden Versand so lange zurück, wie die Brille dafür braucht. Die Demo-Uhr läuft sechsfach, eine Fahrt dauert etwa zwei Minuten.

`npm run shots` legt von allen Zuständen ein Bild von Handy und Brille in `shots/` ab.

### Paket 1: sicher aussteigen

Adresse: `?demo=1&scr=ride&at=07:44`

| Was | Erwartet |
|---|---|
| Brille unterwegs | „2 stops to Steintor“, darunter „Arrives 07:53, in 4 min“. Die Minuten zählen herunter. |
| Brille, ein Halt vorher, im Bus | „Get off next: Steintor“, darunter „Press stop, arrives …“. |
| Handy, Kopf der Fahrt | Je Phase ein Satz und rechts die Minuten groß: „Bus 700 leaves at …“, „2 stops to go“, „1 stop to go“. |
| Handy, Fortschrittslinie | Halte als Punkte, die Position als Ring, der Ausstieg als oranger Punkt. |
| Handy, Alarm | „Get off now“ groß in Orange, darunter „Arrives …“. |
| Handy, Ton aus | Meldung „Phone stays silent“ mit dem Knopf „Turn on tone“. Mit `&tone=1` fehlt sie. |
| Verspätung im Zeitstrahl | „+2 min“ in der Warnfarbe, die Planzeit durchgestrichen. |

Mit `&short=1` wartet der Bus am Halt vor dem Ausstieg. „Get off now“ darf erst kommen, wenn er dort abgefahren ist.

### Paket 2: sehen, ob es klappt

| Was | Adresse | Erwartet |
|---|---|---|
| Abfahrten | `?demo=1&scr=deps` | Titel „Departures“. Abfahrten unter „Am Küchengarten“ mit „2 min walk“. Rechts die Minuten groß, „~“ davor bei Bus 170. Darunter „~ timetable only“. |
| Brillenstatus | `?demo=1&scr=ride&at=07:44` im Simulator | Im Kopf der Fahrt steht klein „Glasses connected“. Im Browser ohne Simulator fehlt die Zeile. |
| Brille getrennt, Ton aus | `…&glasses=off` | Rote Meldung „Glasses disconnected“, „Your stop alert will not show.“, Knopf „Turn on tone“. |
| Brille getrennt, Ton an | `…&glasses=off&tone=1` | Dieselbe Meldung mit „The phone beeps instead.“, ohne Knopf. |
| Puls | `…&link&scr=ride&at=07:44` im Simulator | Der Rahmen von „Get off now“ wechselt 8 s lang jede Sekunde, steht dann dick, wechselt bei der Ankunft noch 4 s und steht wieder. |
| Quittung | `…&tone=1` im Simulator | Dritte Zeile „Press: got it“. Ein Druck beendet den Alarm. Der Beleg zeigt danach „0 inputs“. |
| Ohne Live-Zeiten | `…&scr=ride&at=07:44&timetable=1` | Brille: „~ Soon: Steintor“, „Arrives …“, dünner Rahmen ohne Puls. Handy: „Get off soon“ in Weiß statt Orange. |

### Paket 3: das Handy aufräumen

| Was | Adresse | Erwartet |
|---|---|---|
| Startseite | `?demo=1` | Nur das Logo im Kopf. „Quick ride“, „Favorites“ mit „Add favorite“ als letzter Zeile, dann „Settings“ und „How to ride“. Keine orange Leiste. |
| Erster Besuch | `?demo=1&fresh=1` | „Tells you one stop ahead.“ im Kopf, „How to ride“ ganz oben, „No favorites yet.“, unten die orange Leiste „Add favorite“. |
| Settings | `?demo=1&scr=settings` | Schalter, Tontest, die Gesten als Tabelle, „About“ mit dem Satz zum Standort, den Quellen und der Version. |
| Ausstieg wählen | `?demo=1&scr=exit` | Linie als dunkle Marke über dem Ziel. Die Halte als Linie mit Zeit und „1 stop“, „2 stops“. Erste Zeile „You board here, Bay 1“. Der angetippte Halt wird orange. |
| Favorit | `?demo=1&scr=fav` | Unten die orange Leiste „Start ride“. Der Tipp startet die gezeigte Verbindung. |
| Neuer Favorit | über „Add favorite“ | Die Leiste „Save favorite“ ist anthrazit. Keine Leiste trägt einen Pfeil. |

Von Hand zu prüfen, weil die Demo keinen Schalter dafür hat: die Startseite direkt nach einer Ankunft („Last ride“ oben, eine Zeile), sechs Favoriten („6 of 6“ und der Satz darunter), lange Haltestellennamen bei 375 px Breite.

## 2. Auf der Brille

```
npm run dev
npm run qr http://<LAN-Adresse>:5186/
```

Den QR-Code in der Even App scannen. Handy und Rechner müssen im selben Netz sein. Für die Demo `?demo=1` an die Adresse hängen.

Das zeigt nur die Brille:

- ob der feste dicke Rahmen nach dem Puls im Augenwinkel auffällt
- ob „~ Soon: Steintor“ und „Press: got it“ in der Schrift der Firmware in die Zeile passen
- ob die Meldung „Glasses disconnected“ erscheint, wenn die Brille ins Etui kommt, und nach dem Aufsetzen verschwindet
- ob die 10 s Wartezeit vor der Meldung zu den Wacklern der Verbindung passen
- ob der Start eines Favoriten am Handy die Fahrt auf der Brille führt

Mit gesperrtem Handy lässt sich das nur mit einem Beta-Build prüfen. Der ersetzt den einen Beta-Platz der App und kommt erst nach dieser Durchsicht.

## 3. Was eine Entscheidung braucht

- **Orange (B6 in Paket 3):** Orange steht nur noch für die eigene Haltestelle und den Fahrtstart. „Add favorite“ ist mit Favoriten eine Zeile der Liste, „Save favorite“ ist anthrazit. Das ändert die Rolle einer Farbe im gemeinsamen Designsystem.
- **Beleg:** Er speichert zusätzlich den Ausstieg und die Linien. Der Druck, der den Alarm beendet, zählt nicht mehr als Eingabe. Ohne Live-Zeiten steht im Beleg „Soon: Steintor“ als eigener Hinweis.
- **Einstellungen:** Schalter und Kleingedrucktes liegen auf einer eigenen Seite und sind während einer Fahrt nicht erreichbar.

## 4. Bekannt und offen

- Im Alarm nennt der Kopf der Fahrt in der Demo 07:54 als Ankunft, der Zeitstrahl 07:55. Die Ursache ist nicht untersucht.
- Der Zustand „Tone blocked“ ist nur durch Tests gedeckt.
- Die Namen unter der Fortschrittslinie sind nur bei 480 px Breite gesehen.
- Die Sendezeit des Pulses ist geschätzt (zwölf Wechsel je Alarm), nicht gemessen.
- Die Fahrtansicht nach der Ankunft zeigt weiter „Hints“, „Inputs“ und „Ride“ als Kennzahlen. Die Startseite zeigt die letzte Fahrt schon ohne Zählung.
