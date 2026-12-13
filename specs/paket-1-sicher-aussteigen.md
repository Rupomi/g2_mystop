# Paket 1: Sicher aussteigen

Status: entschieden, bereit zur Umsetzung (13.12.2026). Herkunft: [discovery/ux-recherche.md](../discovery/ux-recherche.md) (Runde 1) und [discovery/runde-2-wecker.md](../discovery/runde-2-wecker.md) (Runde 2). Visuell im Design-Canvas „My Stop: UX-Änderungen“ (Seiten Brille, Handy, Discovery).

Umfang: **A1, A3, C1, C2, B2**. Die IDs sind dieselben wie im Canvas.

## Problem

Wer mit My Stop fährt, verlässt sich darauf, an der richtigen Haltestelle rechtzeitig Bescheid zu bekommen. Heute gibt es dabei fünf Lücken:

- **Keine Uhrzeit:** Unterwegs zeigt die Brille nur „2 stops · Steintor“. Ob der Hinweis rechtzeitig kommt und ob das Bild noch lebt, sieht man nicht. Eine eingefrorene Anzeige sieht genauso aus wie eine laufende.
- **Kein Haltewunsch:** Im Bus sagt die Vorwarnung nicht, dass man den Haltewunsch drücken muss. An Bedarfshalten fährt der Bus sonst durch.
- **Zu früh am vorletzten Halt:** „Get off now“ kommt 45 s vor der Ankunft, auch wenn der Bus noch am Halt davor steht. In der Innenstadt stehen dort die Türen offen, und wer der Brille folgt, steigt eine Haltestelle zu früh aus.
- **Stilles Handy:** Der Handy-Ton als zweiter Kanal ist standardmäßig aus. Blockiert der Browser ihn, erfährt es niemand. Wer döst oder nicht hinschaut, bekommt keinen Alarm und weiß es vorher nicht.
- **Fahrtansicht ohne Ziel und Position:** Der Titel lautet „Quick ride“ statt des Ziels. Orange markiert die aktuelle Position, nicht den Ausstieg. Eine Kennzahl („Changes 0“) belegt Platz, ohne etwas zu sagen.

## Lösung

- **A1, Ankunftszeit auf der Brille:** Unterwegs zeigt das Band „2 stops to Steintor“ und darunter die Ankunft mit Restminuten, „Arrives 07:53, in 4 min“. Die Minuten zählen herunter, so fällt auch ein eingefrorenes Bild auf.
- **A3, Haltewunsch im Bus:** Im Bus sagt die Vorwarnung „Press stop, arrives 07:53“. Bei Bahnen bleibt sie wie heute.
- **C1, „Now“ erst nach dem Halt davor:** „Get off now“ kommt nie, solange das Fahrzeug noch am Halt vor dem Ausstieg steht. Bis dahin bleibt die Vorwarnung stehen. Bei sehr kurzem Abstand kommt der Alarm spätestens 20 s vor der Ankunft.
- **C2, stiller Alarm wird sichtbar:** Ist der Ton aus, sagt das Handy während der Fahrt „Phone stays silent“, mit einem Knopf zum Einschalten. Ist der Ton blockiert, sagt es „Tone blocked“, mit einem Knopf, der ihn freigibt.
- **B2, Fahrt mit Fortschrittslinie:**
  - Die Fahrtansicht auf dem Handy trägt das Ziel als Titel.
  - Direkt im dunklen Kopf steht je Phase der eine Wert, auf den es ankommt, etwa „1 stop to Steintor“ mit „2 min“ rechts und darunter „Get off next, arrives 07:53“.
  - Darunter liegt eine Fortschrittslinie: Halte als Punkte, die Position als Ring, der Ausstieg als oranger Punkt.
  - Im Zeitstrahl ist der Ausstieg orange und die aktuelle Position anthrazit.

## Nutzergeschichten

1. Als Pendler möchte ich unterwegs auf der Brille sehen, wann ich ankomme, damit ich weiß, dass der Hinweis rechtzeitig kommen wird.
2. Als Pendler möchte ich die Restminuten bis zur Ankunft sehen, damit ich einschätzen kann, ob ich noch lesen oder dösen kann.
3. Als Fahrgast mit verspätetem Bus möchte ich, dass die Ankunftszeit auf der Brille der Live-Zeit folgt, damit ich keinem alten Fahrplanwert vertraue.
4. Als Fahrgast möchte ich merken, wenn die Brille nicht mehr aktualisiert wird, damit ich nicht auf einen eingefrorenen Zähler vertraue.
5. Als Fahrgast ohne Live-Daten möchte ich die Ankunft weiter mit „~“ markiert sehen, damit ich weiß, dass sie nur aus dem Fahrplan stammt.
6. Als Fahrgast mit einer Störungsmeldung möchte ich die Meldung und die Ankunftszeit gleichzeitig sehen, damit eine wichtige Information nicht die andere verdrängt.
7. Als Busfahrgast möchte ich einen Halt vorher „Press stop“ lesen, damit der Bus an meiner Haltestelle hält.
8. Als Ortsfremder, der den Haltewunsch-Knopf nicht kennt, möchte ich daran erinnert werden, damit ich nicht an einem Bedarfshalt vorbeifahre.
9. Als Bahnfahrgast möchte ich keine „Press stop“-Zeile sehen, damit die Brille mir nichts Falsches sagt.
10. Als Busfahrgast mit Umstieg möchte ich neben „Press stop“ weiter sehen, womit es danach weitergeht, damit mir der Umstieg nicht entgeht.
11. Als Fahrgast in der Innenstadt möchte ich „Get off now“ erst bekommen, wenn der Bus den Halt davor verlassen hat, damit ich nicht eine Haltestelle zu früh aussteige.
12. Als Fahrgast möchte ich, dass die Vorwarnung stehen bleibt, solange der Bus am Halt davor steht, damit ich weiß, dass mein Halt der nächste ist.
13. Als Fahrgast bei sehr kurzem Haltestellenabstand möchte ich trotzdem rechtzeitig vor der Ankunft gewarnt werden, damit die Regel mich nicht zu spät weckt.
14. Als Fahrgast auf einer Fahrt mit nur einem Halt möchte ich, dass „Get off now“ erst nach der Abfahrt an meinem Einstieg kommt, damit der Alarm nicht schon beim Einsteigen auslöst.
15. Als Fahrgast, dessen Position schon nah am Ausstieg ist, möchte ich den Alarm trotzdem erst nach dem Halt davor bekommen, damit ein naher vorletzter Halt nicht zu früh auslöst.
16. Als Fahrgast möchte ich, dass Handy und Brille dieselbe Phase zeigen, damit sie sich nicht widersprechen.
17. Als Fahrgast, der den Handy-Ton nie eingeschaltet hat, möchte ich beim Fahrtstart erfahren, dass das Handy still bleibt, damit ich mich nicht auf einen Ton verlasse, der nicht kommt.
18. Als Fahrgast möchte ich den Ton direkt aus diesem Hinweis einschalten, damit ich nicht in die Einstellungen suchen muss.
19. Als Fahrgast, der die Fahrt über die Brille gestartet hat, möchte ich erfahren, wenn der Ton blockiert ist, damit ich ihn mit einem Tippen freigeben kann.
20. Als Fahrgast auf einem Handy ohne Web-Audio möchte ich ehrlich gesagt bekommen, dass das Handy hier nicht piepen kann, damit ich auf die Brille achte.
21. Als Fahrgast mit eingeschaltetem und funktionierendem Ton möchte ich keinen zusätzlichen Hinweis sehen, damit die Fahrtansicht übersichtlich bleibt.
22. Als Fahrgast möchte ich in der Fahrtansicht das Ziel als Titel sehen, damit ich auf einen Blick weiß, wohin diese Fahrt geht.
23. Als Fahrgast auf einer schnellen Fahrt möchte ich den Namen meiner Ausstiegshaltestelle als Titel sehen und nicht „Quick ride“, damit der Titel etwas sagt.
24. Als Fahrgast vor dem Einsteigen möchte ich sehen, in wie vielen Minuten mein Bus fährt und wie weit es zu Fuß ist, damit ich weiß, ob ich mich beeilen muss.
25. Als Fahrgast an Bord möchte ich sehen, wie viele Halte es noch bis zu meinem Ausstieg sind und wie viele Minuten, damit ich die Fahrt einschätzen kann.
26. Als Fahrgast einen Halt vor dem Ziel möchte ich auf dem Handy „Get off next“ mit der Ankunftszeit sehen, damit Handy und Brille dasselbe sagen.
27. Als Fahrgast möchte ich auf einer Linie sehen, wo ich gerade bin und wo ich aussteige, damit ich die Fahrt ohne Lesen verstehe.
28. Als Fahrgast möchte ich meinen Ausstieg in Orange sehen, damit Orange überall „deine Haltestelle“ bedeutet, wie der Punkt im Logo.
29. Als Fahrgast möchte ich vergangene Halte gedämpft sehen, damit der Rest der Fahrt hervorsticht.
30. Als Fahrgast mit Umstieg möchte ich auf der Linie der aktuellen Etappe sehen, womit es danach weitergeht, damit ich den nächsten Schritt kenne.
31. Als Fahrgast ohne Umstieg möchte ich keine Kennzahl „Changes 0“ sehen, damit nur zählt, was etwas sagt.
32. Als Fahrgast mit verspätetem Bus möchte ich die Verspätung weiter im Zeitstrahl sehen („+2 min“), damit ich nichts verliere, was die App heute schon zeigt.
33. Als Fahrgast nach der Ankunft möchte ich den Beleg wie heute sehen, mit dem Ziel als Titel, damit die Ansicht konsistent bleibt.
34. Als Fahrgast, dessen Position den Haltezähler zurückhält, möchte ich auf dem Handy dieselbe Haltestellenzahl wie auf der Brille sehen, damit beide Anzeigen übereinstimmen.
35. Als Mitentwickler (Rupomi) möchte ich den Farbwechsel von Orange vor dem Push sehen, damit ich ihn mittragen oder zurückdrehen kann.

## Umsetzungsentscheidungen

### Gestaltungsregeln

Neue und geänderte Texte und Elemente dieses Pakets vermeiden die Muster, die der Nutzer am 13.12.2026 ausgeschlossen hat („20 Signs a Design Is AI Slop“). Für dieses Paket heißt das:

- **Kein „·“ zwischen Wörtern in neuen Texten.** Stattdessen Komma, ganzer Satz, eigene Zeile oder eigene Spalte. Texte, die das Paket nicht anfasst, bleiben, wie die App sie heute zeigt, etwa der Beleg „Arrived · Steintor · 07:52“.
- **Keine Überzeilen über Titeln, keine Pills über Überschriften.**
- **Keine neuen Karten.** Das Paket nutzt die vorhandenen Spurt-Komponenten (Zeilen, Meldungen, Kopf). Neue Inhalte stehen direkt auf ihrer Fläche, getrennt durch Linien.
- **Keine Statuspunkte und nichts, was pulsiert,** außer dem Brillenrahmen beim Alarm. Live und Status zeigt die App als Text oder Icon.
- **Keine Pfeile in Knöpfen.** Die Richtung einer Linie („Bus 700 → Hauptbahnhof“) ist Information und bleibt.
- **Keine erfundenen Zahlen.** Kein Akkustand und keine geschätzte Statistik ohne Grundlage.
- **Ganze Sätze statt Zwei-Wort-Fragmenten.** Die Wörter „quiet“ und „real“ kommen nicht vor, auch nicht im Deutschen („ruhig“, „echt“).
- **Gilt nicht für die Farben der App.** Warmweiß, Anthrazit und Signal-Orange sind das Designsystem Spurt und bleiben.

### Module und Nähte

Es gibt drei Nähte, alle rein und mit vitest testbar. Die Orchestrierung (`app`) und die Handy-Seite (`phone`) werden dabei dünner, nicht dicker. So verlangt es die CLAUDE.md der App.

- **Fahrtlogik (`ride`):**
  - **C1** ändert, wann die Phase `alarm` beginnt. Die Naht ist `phaseOf(ride, now)`.
  - **B2** bekommt eine neue reine Funktion `progressOf(ride, view, now)`. Sie liefert den Fortschritt der Fahrt, den heute die Handy-Seite selbst ausrechnet.
- **Fahrtband (neues reines Modul `band`):** Es ist herausgelöst aus dem Rendern der Fahrt in `app` und baut die Brillentexte der Phasen `ride`, `early`, `warn` und `alarm`.
  - Es bekommt Fahrt, Fahrtansicht, Zeit und einen kleinen Kontext: die Zeile einer laufenden Störung oder Meldung und ob der Puls gerade an ist.
  - Es liefert Zeilen, eine semantische Helligkeit (`lo`, `mid`, `hi`) und eine Rahmenstärke (0, 1 oder 3).
  - Die Helligkeitswerte der Brille kennt weiter nur `glasses`; `app` übersetzt sie.
  - Die Detailansicht (drei Halte mit Uhrzeit) und alle anderen Phasen bleiben vorerst in `app`.
- **Alarm (`alert`):** C2 bekommt eine kleine reine Funktion. Sie entscheidet aus den Einstellungen und dem letzten Ergebnis eines Tons, welchen Hinweis das Handy zeigt.

### C1: „Get off now“ nicht vor der Abfahrt vom Halt davor

Der Alarm einer Etappe beginnt zum späteren von zwei Zeitpunkten. Bis dahin bleibt die Phase `warn`.

1. Der Beginn wie heute: 45 s vor der Ankunft, oder sobald die Position „nah“ meldet.
2. Die Abfahrt vom Halt vor dem Ausstieg, mit Live-Zeit, wenn es eine gibt.

Zwei Grenzen gelten dabei:
- Der Alarm beginnt spätestens 20 s vor der Ankunft, auch wenn die Abfahrt vom Halt davor später liegt. Dafür gibt es eine neue Konstante neben `ALARM_LEAD`.
- Auf einer Etappe mit nur einem Halt ist der Halt davor der Einstieg.

Weitere Folgen:
- Die Nähe-Meldung der Position wirkt erst ab dieser Abfahrt. Der Zeitpunkt der Meldung bleibt gespeichert, nur der Alarm wartet.
- Quittieren und Ende des Alarms (60 s nach Ankunft) bleiben gleich. Sie beziehen sich auf den neuen Beginn.
- Das Hinweisprotokoll und der Beleg folgen automatisch, weil sie die Phase lesen.
- Neues Demo-Flag `&short=1`: Der Halt vor Steintor liegt dann nur etwa 40 s davor, sodass die Regel im Simulator sichtbar wird. Das Flag kommt in die README.

### A1: Ankunft und Restminuten unterwegs

- In der Phase `ride` (zwei oder mehr Halte, ohne Detailansicht) hat das Band diese Zeilen:
  1. Zeile 1: „2 stops to Steintor“, mit „~“ davor bei alten oder Fahrplandaten. Heute steht dort „2 stops · Steintor“. Die neue Form passt zur zweiten Zeile und zum Handy.
  2. Zeile 2 neu: „Arrives 07:53, in 4 min“.
  3. Zeile 3, nur wenn vorhanden: eine Störung („Cancelled – check yourself“, „No live data – check yourself“) oder die gedimmte Kopfzeile einer Meldung.
- Bisher verdrängte eine Störung die Zeile 2. Jetzt rückt sie nach unten. Drei Zeilen passen unter das freie Mittelfeld.
- Die Ankunftszeit ist dieselbe, die die Vorwarnung nutzt: live, oder durch die Position verschoben.
- Die Minuten werden gerundet, wie `minsUntil` es heute tut. Bei 0 heißt Zeile 2 nur „Arrives 07:53“.
- Lange Haltestellennamen kürzt das Band wie heute. Zeile 1 bleibt eine Zeile.
- Die Helligkeit bleibt gedimmt (`lo`). Ein Neuaufbau pro Minute kommt dazu; das ist im Budget.
- Die Phase `early` bleibt unverändert.

### A3: „Press stop“ im Bus

- Gilt nur in der Phase `warn` und nur auf Etappen, deren Verkehrsmittel ein Bus ist. Dazu zählen dieselben Arten, nach denen das Band heute „Bay“ statt „Pl.“ schreibt. Die Menge wird an einer Stelle geführt und von beiden Stellen genutzt.
- Zeile 2 wird „Press stop, arrives 07:53“. Hält die Position den Alarm zurück und ist die Planzeit vorbei, heißt sie „Press stop, running late“.
- Folgt eine weitere Etappe, steht deren Hinweis in Zeile 3, zum Beispiel „Then Tram 4“ oder „Tram 4 Pl. 2 +3 min“. Er wird nicht an Zeile 2 angehängt, damit nichts abgeschnitten wird.
- Eine Störung ersetzt Zeile 2 wie heute.
- Bei Bahnen bleibt die Vorwarnung wörtlich wie heute.

### C2: Stiller Alarm wird sichtbar

- `app` verwirft das Ergebnis eines Tons nicht mehr. Das letzte Ergebnis (`played`, `blocked`, `unsupported`) steht im Zustand der Sitzung. Es wird nicht gespeichert, weil es nach einem Neuladen der WebView nicht mehr stimmt.
- Die reine Funktion in `alert` liefert einen von vier Zuständen. Die Handy-Texte sind Englisch:

  | Zustand | Bedingung | Hinweis auf dem Handy | Knopf |
  |---|---|---|---|
  | `silent` | Ton aus | „Phone stays silent“ / „Only the glasses will show “Get off”.“ | „Turn on tone“ |
  | `blocked` | Ton an, letzter Versuch blockiert | „Tone blocked“ / „Tap once so the phone may beep.“ | „Allow tone“ |
  | `unsupported` | Ton an, Web-Audio fehlt | „This phone can't beep here“, ohne Knopf | – |
  | `ok` | Ton an, sonst | kein Hinweis | – |

  - „Turn on tone“ schaltet den Ton ein. Dieser Tipp ist zugleich die Geste, die Web-Audio freigibt.
  - „Allow tone“ gibt Web-Audio frei und setzt den Zustand auf `ok` zurück.
- Der Hinweis steht in der Fahrtansicht des Handys direkt unter dem Kopf. Er erscheint von der Phase `access` bis vor `arrived`, nicht im Beleg.
- Er nutzt die vorhandene Spurt-Meldung in Warnfarbe, nicht Orange. Der Knopf steht unter dem Text über die ganze Breite und ist anthrazit gefüllt: Neben dem Knopf blieben bei 390 px nur rund 160 px für den Satz.
- Auf der Brille erscheint kein Hinweis. Das Band bleibt der Fahrt vorbehalten.
- Der Standard bleibt Ton aus. Vibration ist keine Option, weil die WebView der Even-App nicht vibriert.

### B2: Fahrtansicht mit Fortschrittslinie

**`progressOf` liefert die eine Wahrheit** darüber, wo die Fahrt steht. Die Haltestellenzahl wird schon heute aus der Phase abgeleitet, damit Handy und Brille übereinstimmen, auch wenn die Position den Zähler zurückhält; das bleibt so. Die Form:

```ts
interface Progress {
  leg: number                 // aktuelle Etappe
  stops: {
    name: string
    time: number              // Ankunft, sonst Abfahrt, live wenn bekannt
    lateMin: number           // ≥ 1 nur bei mindestens 1 min Verspätung
    state: 'passed' | 'here' | 'ahead' | 'exit'
    leg: number
  }[]                         // alle Halte vom ersten Einstieg bis zum letzten Ausstieg, Umstiegshalte einmal
  toExit: number              // Halte bis zum Ausstieg der aktuellen Etappe
  toEnd: number               // Halte bis zum Ziel
  arrives: number             // Ankunft am Ziel (live, durch die Position verschoben)
  exitArrives: number         // Ankunft am Ausstieg der aktuellen Etappe
}
```

**Titel**
- Der Titel ist das Ziel der Fahrt. Darüber steht keine Überzeile.
- Eine schnelle Fahrt bekommt als Ziel den Namen der Ausstiegshaltestelle statt „Quick ride“. Bei Favoriten bleibt ihr Name.
- Die Linie nennt der Live-Block („Bus 700 leaves at 07:47“) und der Kopf des Zeitstrahls, wie heute.
- Die Zeile unter dem Zeitstrahl heißt „Updated 07:51“. Die Zusätze „Live per trip“ und „Live for the whole route“ entfallen: Fehlen Live-Daten, sagt das schon eine eigene Meldung.

**Live-Block im dunklen Kopf.** Er ersetzt die Zeile mit drei Kennzahlen und steht direkt auf dem Anthrazit, ohne eigene Kartenfläche. Vom Titel trennt ihn eine Haarlinie.

| Phase | Zeile 1 | Wert rechts | Zeile 2 |
|---|---|---|---|
| `access` | „Bus 700 leaves at 07:47“ | „3 min“ | „Walk 2 min to Am Küchengarten, Bay 1“, ohne Gehweg nur „From Bay 1“ |
| `ride`, `early` | „2 stops to go“ | „4 min“ | „Arrives 07:53“, bei weiteren Etappen „Arrives 07:53, then Tram 4“ |
| `warn` | „1 stop to go“ | „2 min“ | „Get off next, arrives 07:53“ |
| `alarm` | „Get off now“ in Anton 44, orange | kein Wert | „Arrives 07:53“ |
| `transfer`, `missed` | bisherige Texte der Phase, im Live-Block | | |

Der Wert rechts ist vor dem Alarm immer die Minutenzahl, in Anton 44 mit kleinem „min“: erst bis zur Abfahrt, dann bis zum Ausstieg. So bleibt ein Wert der größte neben dem Titel. Zeile 1 wiederholt das Ziel nicht, weil es der Titel ist. Die Brille sagt weiter „2 stops to Steintor“, dort gibt es keinen Titel. Im Alarm ersetzt „Get off now“ die Minuten und steht an ihrer Stelle in derselben Größe, im Orange des Ausstiegspunkts. Die Position steht auf der Fortschrittslinie zwischen dem letzten Halt und dem Ausstieg.

Nach der Ankunft zeigt der Kopf den Beleg mit Hints, Inputs und Ride wie heute.

**Fortschrittslinie** im Live-Block, nur für die aktuelle Etappe. Sie ist ein Linienplan, kein Statuspunkt:
- Halte als kleine Punkte, der befahrene Teil kräftig, der Rest blass.
- Die aktuelle Position als Ring, der Ausstieg als größerer oranger Punkt am Ende.
- Vor dem Einsteigen ist der Fußweg gepunktet, und noch nichts ist befahren.
- Die Linie ist das Hauptelement des Kopfs, nicht eine Haarlinie: etwa 6 px stark, die Position als Ring mit 8 px Radius, der Ausstieg als Punkt mit 12 px Radius.
- Unter der Linie stehen bis zu drei Namen in 12 px: der Einstieg, die aktuelle Position (fett) und der Ausstieg (fett). Vor dem Einsteigen steht links „You“. Namen, die sich überlappen würden, kürzt `text.ts`, oder der Einstieg entfällt.

**Zeitstrahl**
- Der Ausstieg jeder Etappe trägt den orangen Punkt und fetten Namen. Die aktuelle Position wird ein anthrazitfarbener Ring, wie auf der Fortschrittslinie. Heute ist es umgekehrt.
- Vergangene Halte sind gedämpft. Halte nach dem Ausstieg kommen nicht dazu.
- „timetable only“ und die Umstiegszeilen bleiben.
- Die Verspätung fällt auf: „+2 min“ steht fett in der Warnfarbe von Spurt, und die Planzeit steht durchgestrichen unter der neuen Zeit. Der Text bleibt „+2 min“.

**Spurt**
- Die Fortschrittslinie wird eine neue kleine Komponente aus vorhandenen Tokens: Anthrazit, Warmweiß, Signal-Orange, gedämpfte Töne auf Anthrazit.
- Es gibt keine neue Schrift und keine neue Farbe außerhalb der Palette.
- Das ist eine kleine Anpassung im Sinne der CLAUDE.md, kein Redesign.

**Orange.** Ab jetzt bedeutet Orange „deine Haltestelle“. Rupomi sieht den Wechsel vor dem Push. Das war die Entscheidung vom 13.12.2026: bauen, Rupomi prüft.

## Testentscheidungen

**Was ein guter Test hier ist**
- Er prüft äußeres Verhalten: Welche Phase, welche Fortschrittswerte, welche Bandzeilen und welcher Hinweiszustand bei gegebener Fahrt und Uhrzeit herauskommen.
- Er prüft keine Zwischenschritte, keine privaten Hilfsfunktionen und kein HTML.

**Was getestet wird**
- **`ride`:** C1 mit Fällen
  - normaler Abstand: unverändert 45 s
  - Fahrzeug noch am Halt davor: weiter `warn`, danach `alarm`
  - sehr kurzer Abstand: spätestens 20 s vorher
  - Fahrt mit einem Halt
  - Nähe-Meldung vor der Abfahrt vom Halt davor
  - Quittieren
  
  Dazu `progressOf` mit Fällen
  - vor dem Einsteigen
  - mitten in der Fahrt
  - durch die Position zurückgehaltener Zähler (muss zur Phase passen)
  - Umstieg
  - Ankunft
- **`band`:**
  - A1: Ankunft, Restminuten, „~“, Störung in Zeile 3, 0 min
  - A3: Bus gegen Bahn, „running late“, Anschluss in Zeile 3, Störung
  - Regression: Phasen `early` und `alarm` und die Bahn-Vorwarnung bleiben wörtlich wie heute.
  - Jede Zeile passt in 324 px, gemessen mit den Metriken aus `text`.
  - Keine Zeile aus A1 und A3 enthält „·“.
- **`alert`:** die vier Zustände von C2 aus Einstellungen und letztem Ergebnis.

**Vorbilder im Code**
- Die Tests der Fahrtlogik mit ihrem Trip-Baukasten (Verkehrsmittel Bus, Live-Zeiten) und Uhrzeiten als Zahlen.
- Der Text-Test „keeps the fixed texts of the ride whole“ für die Passung im Band.
- Die Alarm-Tests für Einstellungen und Ergebnistexte.

**Was nicht unter vitest läuft**
- Die Handy-Seite. Es gibt dort kein Vorbild für Tests, und das HTML ist eine Kante.
- Geprüft wird sie im Simulator per Screenshot der WebView: Phasen `access`, `ride`, `warn`, `alarm` und `arrived` aus `?demo=1&at=07:40`, dazu der Hinweis C2 in beiden Zuständen.

**Simulator je Schritt.** Ein Schritt mit Wirkung auf Brille oder Handy ist erst fertig, wenn er im Simulator gesehen wurde.

**Was nur die Hardware zeigt**
- Schriftbreiten der Firmware für die längeren Zeilen, etwa „Press stop, arrives 07:53“.
- Ob der Ton bei gesperrtem Handy spielt; davon hängt C2 ab.
- Ob der Minutentakt von A1 im Augenwinkel stört.

## Nicht im Umfang

- **A2** (Puls kurz, dann fester Rahmen), **A4** („Press: got it“), **B1** (Abfahrten mit Live-Marke), **B3** (Brillenstatus) und **C6** (ohne Live-Zeiten kein hartes „now“). Das ist Paket 2.
- **B4 bis B8.** Das ist Paket 3.
- **C3** (Position widerspricht dem Plan), **C4** („Missed it“) und **C5** („Extra time to the door“). Das kommt später.
- „Get off now“ im Bus erst bei der Ankunft, mit „Stay seated till it stops“. Das ist bewusst verworfen: Es bleibt bei C1 und einer Leiter für alle Fahrzeuge.
- Halte nach dem Ausstieg im Zeitstrahl.
- Der Beleg auf der Brille in einer Zeile („Arrived at Steintor, 07:52“, im Canvas als A5), die Seite Settings und die übrigen Punkte aus den Canvas-Kommentaren vom 13.12.2026. Sie gehören zu Paket 3 oder brauchen Rupomis Entscheidung.
- Eine Anzeige des Tonzustands auf der Brille.
- Vibration. Sie geht in der WebView der Even-App nicht.
- Änderungen an der Phase `early`.
- Die übrigen „·“ der App, etwa im Beleg, in der Abfahrtsphase der Brille und in den Metazeilen des Handys. Sie zu ersetzen ist eine eigene Änderung über alle Phasen.
- Push, Even-Hub-Portal und eine Versionserhöhung. Die kommen erst mit einem Release.

## Weitere Hinweise

### Arbeitsschritte und Koordination

Simulator (Ports 5186 und 9899) und `npm run check` (der Build schreibt nach `dist`) laufen nie parallel. Parallel arbeiten dürfen nur Schritte mit getrennten Dateien und nur mit vitest und Typecheck. Den vollen Check und den Simulator macht der Koordinator nach jeder Welle.

| Welle | Schritt | Berührt | Fertig, wenn |
|---|---|---|---|
| 1 | **S1 (C1)** | `ride` (Alarmbeginn), Tests der Fahrtlogik, `demo` (Flag `&short=1`), README | Tests grün; im Simulator mit `?demo=1&short=1` bleibt „Get off next“ bis zur Abfahrt vom Halt davor stehen |
| 1 | **S2 (A1, A3)** | neues Modul `band` mit Tests, `app` (Rendern der Fahrt delegiert), `text` (Menge der Busarten) | Tests grün; im Simulator mit `?demo=1&at=07:40` stehen „2 stops to Steintor“, „Arrives 07:53, in N min“ und „Press stop, arrives 07:53“ |
| 2 | **S3 (C2)** | `alert` mit Tests, `app` (Ergebnis merken), `phone` (Hinweis in der Fahrtansicht) | Tests grün; Screenshot der WebView zeigt „Phone stays silent“ und nach einem Tipp keinen Hinweis mehr |
| 3 | **S4 (B2)** | `ride` (`progressOf`) mit Tests, `phone` (Fahrtansicht), Spurt-Komponente | Tests grün; Screenshots der WebView für `access`, `ride`, `warn`, `alarm` und `arrived` |

- S1 und S2 teilen keine Datei und können parallel von zwei Agenten gebaut werden.
- S3 und S4 berühren beide die Fahrtansicht in `phone` und laufen nacheinander.
- Jeder Schritt wird test-first gebaut: erst der rote Test an der Naht, dann der Code.
- Commits entstehen im Submodul je Schritt, sobald der Nutzer sie freigibt.
- Push nur nach Rückfrage. Vor dem Push sieht Rupomi den Farbwechsel von B2.

### Zahlen und Belege

- Die 45 s Vorlauf und 60 s Halten bleiben.
- Die 20 s Untergrenze aus C1 ist eine Abwägung: drei Sekunden Reaktionszeit plus Bremsweg, bei Bussen im Stadtverkehr. Belegt ist sie nicht. Sie wird bei einem Hardware-Test auf Innenstadtlinien überprüft.
- Die Bus-Vorwarnung folgt der Regel der Vestischen: Haltewunsch spätestens einen Halt vorher. Die Vorwarnung kommt schon heute einen Halt vorher, A3 sagt nur, was zu tun ist.
