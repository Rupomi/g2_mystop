# Paket 4: Unterwegs klar sehen

Status: Entwurf vom 13.12.2026, nicht gebaut. Herkunft: UI/UX-Feedback zu My Stop vom 13.12.2026 (acht Punkte, unten als D1 bis D8) und Rückmeldung zum Mockup vom selben Tag (D9, kein Navigationssystem, „How to ride“ unten). Rupomi hat den Änderungen am Designsystem in diesem Feedback zugestimmt. Visuell im Klick-Mockup „My Stop: Paket 4“ (https://claude.ai/artifact/Mg2YBjWGeSjSY5oF5JUaDr): Startseite, Verbindungen, Fahrt zu Fuß (Puffer als Tweak: ok, knapp, zu spät), Fahrt in der Linie 6, lange Namen. Die Ausstiegswahl hat kein Board, sie ändert sich nur durch D5.

Umfang: **D1 bis D9**. Vorher-Bilder aller Zustände liegen in `shots/before/` (Stand `main`, b481119).

Leitlinie: **My Stop ist textbasiert und kein Navigationssystem.** Es gibt keine Karte und keine Abbiegehinweise im Kopf der Fahrt. Die App beantwortet „Schaffe ich es?“ und „Wann steige ich aus?“, nicht „Wie gehe ich hin?“.

Voraussetzung: Pakete 1 bis 3 sind gebaut und auf `main`. Dieses Paket ändert fast nur das Handy. Die Brille bekommt nur in D1 eine Folge (siehe dort).

## Problem

Die Handy-Seite sagt inzwischen das Richtige, aber man muss es suchen:

- **Nur eine Verbindung:** Transitous liefert bis zu drei Verbindungen, das Handy zeigt nur die erste. Wer lieber 5 min später ohne Umstieg fährt, hat keine Wahl. Spätere Verbindungen gibt es gar nicht.
- **Auf dem Weg zur Haltestelle fehlt die eine Frage:** „Schaffe ich es?“ Die Fahrtansicht zeigt die Minuten bis zur Abfahrt, aber nicht, wie lange der Weg noch dauert und wie viel Luft bleibt.
- **Kein Überblick über die ganze Reise:** Die Linie oben zeigt nur die aktuelle Etappe. Bei einem Umstieg sieht man nicht, wie weit man insgesamt ist und wann man ankommt.
- **Die Punktlinie oben wird bei vielen Halten unlesbar.** 18 Halte der Linie 6 sind 18 Punkte ohne Namen. Unten stehen dieselben 18 Halte noch einmal als Liste.
- **Zu viel Rahmen:** Jede Zeile ist eine eigene Karte, jeder Abschnitt hat eine schwarze 2-px-Linie, jedes Symbol eine eigene Kachel, Meldungen haben Rahmen und darin noch einen Knopf. Das wirkt laut und verschachtelt.
- **Der Start ist versteckt:** „Start somewhere else“ ist eine dritte Zeile neben „Where to?“ und taucht auf vier Seiten als eigene Zeile auf. Dass die App vom Standort aus plant, steht nur im Kleingedruckten. Start und Ziel sieht man nie zusammen.
- **Lange Namen brechen schlecht:** „Hannover-Mergenthaler Weg“ bricht als „Hannover-Mergenthaler“ / „Weg“, in Anton 56 px sogar mitten im Wort. Titel haben eine feste Größe, egal wie lang der Name und wie schmal das Handy ist.
- **Die Hauptaktionen stehen unten:** „Start ride“ ist eine Leiste am unteren Rand, „End ride“ ein Knopf unter der ganzen Fahrtliste. Man scrollt für das, was man am häufigsten tut.

## Lösung

- **D1, Verbindungen zur Wahl:** Drei Verbindungen untereinander, vergleichbar nach Abfahrt, Ankunft, Dauer, Umstiegen und Fußweg. „Later“ lädt die nächsten drei. Eine Verbindung ist gewählt, ihre Schritte stehen aufgeklappt darunter, „Start ride“ startet sie.
- **D2, Live auf dem Weg:** Solange man zu Fuß zur Haltestelle oder zum Umstieg geht, zeigt der Kopf drei Zahlen: Gehzeit, Abfahrt, Puffer. Ein Satz sagt, ob es reicht.
- **D3, Fortschritt der Reise:** Ein Balken über die ganze Reise ersetzt die Punktlinie. Darunter „Now“, „Next“ und die Ankunft.
- **D4, Nur was man braucht:** Dekorative und wiederholende Texte entfallen. Jede Seite beantwortet zuerst die eine Frage, wegen der man sie öffnet.
- **D5, Ruhigeres Spurt:** Keine Kartenrahmen um einzelne Zeilen, keine schwarzen Linien unter Abschnitten, keine Symbolkacheln. Abstand und Schriftgröße gliedern.
- **D6, Start und Ziel zusammen:** Ein Feld „From / To“ oben, beide Zeilen tippbar, der Standort ist vorausgewählt. „Start somewhere else“ entfällt.
- **D7, Halte zusammengeklappt:** In der Fahrt stehen nur der nächste Halt, der Ausstieg und dazwischen „13 more stops, 18 min“ zum Aufklappen.
- **D8, Namen und Größen passen sich an:** Titel wählen ihre Größe nach Länge und Breite, brechen nach „-“ und „/“ und sind ausgeglichen.
- **D9, Hauptaktionen oben:** „Start ride“ steht in der Kopfleiste der Verbindungs- und Favoritenseite, „End ride“ oben im dunklen Kopf der Fahrt. Beide sind ohne Scrollen erreichbar.

## Nutzergeschichten

1. Als Fahrgast möchte ich mehrere Verbindungen nebeneinander vergleichen, damit ich zwischen schnell, wenig Umstiegen und wenig Laufen wählen kann.
2. Als Fahrgast möchte ich je Verbindung Abfahrt, Ankunft und Dauer in derselben Spalte lesen, damit ich die Liste überfliege wie eine Tafel.
3. Als Fahrgast möchte ich die Linien einer Verbindung als Marken in einer Reihe sehen, damit ich Umstiege zähle, ohne zu lesen.
4. Als Fahrgast möchte ich sehen, welche Verbindung die schnellste ist oder die wenigsten Umstiege hat, aber nur, wenn das eine andere ist als die erste.
5. Als Fahrgast möchte ich spätere Verbindungen laden, damit ich eine Fahrt für in 20 min vorbereiten kann.
6. Als Fahrgast möchte ich lesen, wann ich losgehen muss („Leave now“, „Leave in 4 min“), damit ich weiß, ob ich mich beeilen muss.
7. Als Fahrgast möchte ich, dass eine nicht mehr erreichbare Verbindung gedämpft ist und nicht startbar, damit ich keinen Bus wähle, der schon weg ist.
8. Als Fahrgast auf dem Weg zur Haltestelle möchte ich Gehzeit, Abfahrt und Puffer auf einen Blick, damit ich weiß, ob ich gehen oder laufen muss.
9. Als Fahrgast, dessen Bus Verspätung hat, möchte ich den Puffer mit der Verspätung gerechnet sehen, damit ich nicht unnötig renne.
10. Als Fahrgast, der es nicht mehr schafft, möchte ich die nächste Verbindung angeboten bekommen, damit ich nicht selbst neu suchen muss.
11. Als Fahrgast möchte ich lesen, ob eine Zeit live ist oder nur aus dem Fahrplan, damit ich weiß, wie sehr ich dem Puffer trauen kann.
12. Als Fahrgast möchte ich in der Fahrt sehen, welchen Teil der Reise ich gerade mache und welcher als nächster kommt.
13. Als Fahrgast möchte ich die verbleibende Reisezeit und die Ankunft sehen, damit ich weiß, wann ich da bin.
14. Als Fahrgast mit Umstieg möchte ich im Fortschritt sehen, wo der Umstieg liegt, damit er mich nicht überrascht.
15. Als Fahrgast möchte ich auf der Startseite und in der Fahrt keine Sätze lesen, die nichts entscheiden, damit ich schneller zur Fahrt komme.
16. Als Fahrgast möchte ich eine ruhige Seite ohne Rahmen um jede Zeile, damit das Wichtige heraussticht.
17. Als Fahrgast möchte ich Start und Ziel zusammen sehen und beide direkt ändern, damit ich nicht nach „Start somewhere else“ suchen muss.
18. Als Fahrgast möchte ich, dass die App ohne mein Zutun von meinem Standort aus plant, und das im Feld „From“ lesen.
19. Als Fahrgast ohne Standort möchte ich im Feld „From“ lesen, dass ein Start fehlt, und dort tippen, damit ich ihn wähle.
20. Als Fahrgast möchte ich Start und Ziel tauschen, damit ich den Rückweg plane.
21. Als Fahrgast möchte ich in der Fahrt den nächsten Halt groß und die übrigen Halte als Zahl sehen, damit 18 Halte mich nicht erschlagen.
22. Als Fahrgast möchte ich die Halte bei Bedarf aufklappen, damit ich prüfen kann, ob der Bus die erwartete Strecke fährt.
23. Als Fahrgast möchte ich lange Haltestellennamen ganz und an einer sinnvollen Stelle umbrochen lesen.
24. Als Fahrgast mit kleinem Handy möchte ich, dass Titel kleiner werden statt abzuschneiden oder drei Zeilen zu füllen.
25. Als Fahrgast möchte ich „Start ride“ oben sehen, sobald eine Verbindung gewählt ist, damit ich nicht an den Schritten vorbei scrollen muss.
26. Als Fahrgast möchte ich „End ride“ oben finden, damit ich eine Fahrt sofort beenden kann, ohne die Liste der Halte zu durchlaufen.
27. Als Fahrgast möchte ich auf der Fahrt keine Abbiegehinweise und keine Karte, damit die App ein ruhiger Aussteige-Wecker bleibt.

## Umsetzungsentscheidungen

### Gestaltungsregeln

Es gelten die Regeln aus Paket 1, Abschnitt „Gestaltungsregeln“, mit einer Änderung: **„Keine neuen Karten“ wird zu „keine Karten um einzelne Zeilen“.** Neu kommt dazu:

- Höchstens eine Ebene Fläche: Seite, darauf Gruppen. Keine Gruppe in einer Karte in einem Abschnitt.
- Gliederung durch Abstand (Abschnitt 32 px, Gruppe 16 px, Zeile 0) und Schriftgröße, nicht durch Linien.
- Linien nur als Haarlinie `--line` zwischen Zeilen einer Liste, eingerückt auf die Textspalte. Keine Linie über der ersten und unter der letzten Zeile.
- Signal-Orange bleibt „deine Haltestelle“ und „Start ride“. Warnfarben nur für Puffer unter 2 min und Störungen.

### Module und Nähte

- **Handy-Daten (`phoneview`):** neue reine Funktionen, alle test-first:
  - `journeyOptions(journeys, now, walkMin)` für D1: Zeilen mit Zeiten, Dauer, Linienmarken, Umstiegen, Fußweg, Marke, Losgeh-Text, `reachable`.
  - `accessStatus(ride, phase, now, walkLeftMin)` für D2: Gehzeit, Abfahrt, Puffer, Lage (`ok`, `tight`, `late`), Satz.
  - `journeyProgress(ride, progress, now)` für D3: Abschnitte mit Anteil, Füllstand, „Now“, „Next“, Ankunft, Restzeit.
  - `stopsDigest(progress)` für D7: nächster Halt, Zahl der übrigen Halte, Zeit bis zum Ausstieg, aufgeklappte Liste.
  - `routeField(state)` für D6: Text und Zustand der Zeilen „From“ und „To“.
  - `titleSize(name)` für D8: Stufe `xl`, `l` oder `m` nach Zeichenzahl und längstem Wort.
- **Handy-Seite (`phone`) und Spurt:** Markup und CSS. `spurt/ride.ts` verliert `routeLine` und bekommt `progressBar`. `bundle.css` verliert die Kartenrahmen der Zeilen und die Linie unter `sp-list__head`.
- **Orchestrierung (`app`):** `plan()` gibt weiter bis zu drei Verbindungen. Neu ist `planLater(dest, after)`, ein zweiter Aufruf von `planJourney` mit `time` eine Minute nach der Abfahrt der letzten Verbindung. `startJourney` bekommt die gewählte Verbindung statt immer `journeys[0]`.
- **Quelle (`transitous`):** keine Änderung. „Later“ nutzt den vorhandenen Parameter `time`. Eine Anfrage je Tipp, kein Nachladen im Hintergrund.

### D1: Verbindungen zur Wahl

Gilt für die Seite „Where to?“ nach der Wahl des Ziels und für die Seite eines Favoriten.

- Abschnitt „Connections“, rechts im Kopf nichts. Darunter bis zu drei Zeilen, nach Abfahrt sortiert.
- **Zeile:**
  - Links groß in Anton 28 px Abfahrt und Ankunft, „07:44–08:20“.
  - Rechts die Dauer in Anton 28 px, „36 min“.
  - Darunter die Linienmarken in einer Reihe: Fußweg als Symbol mit Minuten, dann je Fahrt die dunkle Marke wie in den Abfahrten. Zwischen den Marken ein kleiner Punkt, kein Pfeil.
  - Darunter eine Zeile: Losgehen und Umstiege, „Leave in 4 min, 1 change, 6 min walk“. Ohne Umstieg „direct“.
  - Eine Marke rechts in dieser Zeile, höchstens eine je Verbindung: „Fastest“, „Fewest changes“ oder „Least walking“. Sie steht nur bei einer Verbindung, die nicht die erste ist, und nur, wenn sie in dieser Sache allein vorn liegt.
- **Losgehen:** `leave = Abfahrt der ersten Fahrt − Gehzeit`. „Leave now“ bei 0 bis 1 min, „Leave in N min“, „Leave at 07:58“ ab 15 min. Liegt `leave` mehr als 1 min in der Vergangenheit, ist die Zeile gedämpft, heißt „Too late to reach“ und ist nicht wählbar.
- **Gewählt:** Die erste erreichbare Verbindung ist vorgewählt. Jede Zeile hat links einen Auswahlkreis, der gewählte ist gefüllt, und die gewählte Zeile liegt auf der hellen Fläche `--surface-raised`. Kein Randbalken. Ihre Schritte stehen direkt darunter, wie heute die Liste „Next connection“, aber mit D7 für lange Fahrten. Ein Tipp auf eine andere Zeile wählt sie, die Schritte wandern mit.
- **Later:** Unter den Zeilen ein Textknopf „Later connections“. Er lädt drei weitere und hängt sie an. Höchstens neun Zeilen, danach entfällt der Knopf.
- **Start ride** startet die gewählte Verbindung. Die Hinweise der Leiste aus Paket 3 (B9) bleiben.
- **Brille:** Ein Favorit, der auf der Brille startet, nimmt weiter die erste erreichbare Verbindung. Die Wahl am Handy gilt nur für den Start am Handy.

### D2: Live auf dem Weg

Gilt in den Phasen `access` (zur ersten Haltestelle) und `transfer` (zum Umstieg).

- Der dunkle Kopf zeigt statt einer großen Zahl drei gleich große Werte nebeneinander, je mit kleinem Etikett darunter:
  - **Walk** „3 min“: verbleibende Gehzeit.
  - **Bus leaves** „5 min“ (das Wort nach dem Verkehrsmittel: „Bus leaves“, „Tram leaves“, „Train leaves“): bis zur Abfahrt, mit Verspätung. Nur Fahrplan: „~5 min“.
  - **Buffer** „2 min“: Abfahrt minus Gehzeit.
- Satz und Werte stehen zusammen auf einer Fläche `--surface-raised` im dunklen Kopf, der Satz in Archivo 20 px über den Werten. Ein Gehschritt („Turn right into …“) steht hier nicht, siehe Leitlinie. Der Satz nach Lage:

  | Lage | Bedingung | Satz | Farbe des Puffers |
  |---|---|---|---|
  | ok | Puffer ≥ 2 min | „You will make it.“ | Warmweiß |
  | tight | 0 bis 1 min | „Hurry, it's tight.“ | Signal-Orange |
  | late | unter 0 | „You will not make it. Next: Bus 700 at 07:49, same stop.“ | Warnfarbe |

- **Gehzeit:** Mit Position die Restlänge des Fußwegs ab dem nächsten Punkt (`walk.ts`, vorhandene Gehschritte) bei 1,2 m/s, aufgerundet. Ohne Position die geplante Gehzeit minus die vergangene Zeit, mindestens 0. Die Position bleibt auf dem Handy, es geht keine Anfrage raus.
- **Verspätung:** Die Abfahrt kommt aus der vorhandenen Aktualisierung (F-34). Ist sie verspätet, steht unter „Departs“ „+2“ in Warnfarbe.
- **Nächste Verbindung bei „late“:** Die App nutzt die schon vorhandene Neuplanung (F-26). Ist noch keine bekannt, steht „Looking for the next one…“.
- **Aktueller Standort:** nur als Text: „Now: Walk to Am Küchengarten“ im Kopf und in der Liste „Your trip“ eine Zeile „You“ mit Ring vor der Haltestelle. Die Gehschritte aus F-35 bleiben auf der Verbindungsseite, wo sie heute stehen, und wandern nicht in die Fahrt.
- Die Phase `ride` zeigt weiter die Minuten bis zum Aussteigen als eine große Zahl, daneben „15 stops to go“ und „Next stop: Braunschweiger Platz“, auf derselben Art Fläche.

### D3: Fortschritt der Reise

- Die Punktlinie im Kopf (`routeLine`) entfällt ganz.
- **Balken:** volle Breite, 8 px hoch, Abschnitte nach Dauer: Fußweg gestrichelt, Fahrten voll, Umstieg als Lücke von 4 px. Der vergangene Teil ist Warmweiß, der Rest 30 % Warmweiß. Am Ende der orange Punkt, das Logo-Ende. Ein Ring markiert „jetzt“.
- Unter dem Balken zwei Zeilen in Archivo 15 px:
  - „Now“ und der Abschnitt: „Bus 170 to Steintor“, „Walk to Am Küchengarten“, „Change at Steintor“.
  - „Next“ und der nächste Schritt mit Zeit: „Change to Line 6, 07:55, Platform 2“, beim letzten Abschnitt „Get off at Messe/Ost, 08:20“.
- Rechts neben dem Titel des Kopfs die Ankunft, „Arrives 08:20“, darunter die Restzeit, „in 36 min“.
- Bei einer Fahrt ohne Umstieg und ohne Fußweg hat der Balken einen Abschnitt.

### D4: Nur was man braucht

Ein Text bleibt nur, wenn er eine Entscheidung trägt oder ohne ihn etwas fehlt. Zu diesem Paket gehören:

| Seite | Stelle | Jetzt |
|---|---|---|
| Fahrt | Kopf nach Ankunft, „You have arrived. This is all the glasses asked of you.“ | „Arrived 07:53“ |
| Fahrt | Kennzahlen „Hints“, „Inputs“, „Ride“ nach Ankunft | entfallen, die Liste der Hinweise bleibt |
| Fahrt | „Glasses connected“ | kleines Brillensymbol rechts im Kopf, Text nur bei Trennung (B3 bleibt) |
| Fahrt | Meldung „Phone stays silent“ mit Rahmen und Knopf | eine Zeile mit Schalter „Phone tone“ unter dem Kopf |
| Fahrt | Kopf „Ride“ mit „Bus 700“ rechts | entfällt, die Liste folgt direkt |
| Fahrt | „Updated 07:44“ unter der Liste | „live 07:44“ klein im Kopf neben der Ankunft |
| Verbindung | Untertitel „From where you are, leaving now.“ | entfällt, das Feld D6 sagt es |
| Verbindung | Kopf „Next from here“ mit „From here · 1 change · arrives 19:40“ | entfällt, D1 zeigt es je Zeile |
| Verbindung | „live“ und „timetable only“ am Ende jeder Etappe | „~“ vor der Zeit, wie in den Abfahrten |
| Where to? | Untertitel „Plans from where you are via the best stop nearby.“ | entfällt |
| Neuer Favorit | Untertitel „A favorite is a destination. Rides start from where you are.“ | „Rides start from where you are.“ unter dem Feld „From“ |
| Störung | ganzer Text der Meldung | Titel, Text eingeklappt („More“) ab 2 Zeilen |

### D5: Ruhigeres Spurt

Änderungen in `spurt/bundle.css` und `tokens.css`, die Farben, Schriften und das Logo bleiben:

- **Zeilen:** `sp-row` ohne eigene Fläche und Rundung. Eine Liste ist eine Fläche `--surface-raised` mit Radius 6 px, die Zeilen darin trennt eine Haarlinie ab der Textspalte.
- **Abschnittsköpfe:** `sp-list__head` ohne 2-px-Linie, Anton 28 px statt 36 px, 32 px Abstand nach oben, 8 px nach unten. Die Meta rechts im Kopf entfällt, wo D4 sie streicht.
- **Symbole:** ohne Kachel (`--surface-sunken`), 24 px direkt in der Zeile, Farbe `--ink-muted`.
- **Meldungen:** ohne Rahmen, Fläche `--warning-soft` oder `--danger-soft`, Symbol ohne gelbe Kachel. Ein Knopf in einer Meldung wird ein Textknopf rechts.
- **Zeitstrahl (`sp-log`):** ohne eigene Karte, er steht direkt auf der Seite.
- **Zurück-Link:** ohne Unterstrich und Rahmen.
- **Dunkler Kopf:** ohne die Trennlinie unter dem Titel.
- **Leisten unten:** bleiben, ohne die Linie über der Leiste.

### D6: Start und Ziel zusammen

- **Feld „From / To“:** zwei Zeilen in einer Fläche, links verbunden durch die Linie aus dem Logo: Ring für den Start, oranger Punkt für das Ziel. Rechts ein runder Knopf „Swap“ mit Symbol.
  - **From**, vorausgewählt „Your location“, darunter klein „Near Am Küchengarten“.
  - **To**, leer „Where to?“ in `--ink-muted`.
  - Ein Tipp auf eine Zeile öffnet die Suche für diese Zeile. In der Suche für „From“ steht als erster Treffer „Your location“.
- **Wo:** oben auf der Startseite statt der Zeilen „Where to?“ und „Start somewhere else“, oben auf der Seite der Verbindungen und auf der Seite „New favorite“. Die Seite der Abfahrten zeigt nur die Zeile „From“.
- **Ohne Standort:** „From“ zeigt „Choose a start“ in Signal-Ink mit dem Hinweis „Location is off“. Wo es einen festen oder letzten Start gibt, ist er vorausgewählt und heißt so: „Leinaustraße, your fixed start“.
- **Gewählter Start** gilt wie heute für die nächste Fahrt (F-08). Ein „x“ in der Zeile setzt ihn auf „Your location“ zurück.
- **Swap** tauscht beide Zeilen. Ist „From“ der Standort, wird „To“ der Standort als Ziel nur, wenn eine Position da ist. Sonst ist „Swap“ grau.
- Die Seite `qorigin` und die Zeile `fromRow` entfallen. „Departures nearby“ bleibt eine Zeile unter dem Feld.

### D7: Halte zusammengeklappt

- **In der Fahrt** zeigt die Liste je Fahrt-Abschnitt:
  - den Einstieg, wenn er noch vor einem liegt, sonst nichts,
  - den nächsten Halt fett, mit Zeit: „Next stop: Goetheplatz, 07:51“,
  - eine Zeile „13 more stops, 18 min“ als Knopf mit Pfeil zum Aufklappen,
  - abgeschlossene Abschnitte zusammen in einer grauen Zeile mit Haken: „Walk, Bus 170, change at Steintor“,
  - den Ausstieg mit orangem Punkt und Zeit.
- Aufgeklappt stehen alle Halte wie heute. Der Zustand bleibt bis zum Ende der Fahrt.
- Bei 0 übrigen Halten entfällt die Zeile, bei einem steht der Halt selbst.
- **In der Verbindung (D1)** zeigt jede Fahrt „18 stops“ als Textknopf, aufgeklappt die Halte mit Zeit.
- **Ausstiegswahl (B5)** bleibt vollständig, weil man dort den Halt sucht.

### D8: Namen und Größen passen sich an

- **Stufen:** `titleSize` wählt die Stufe nach dem Namen:

  | Stufe | Bedingung | Anton |
  |---|---|---|
  | `xl` | bis 12 Zeichen, kein Wort über 10 | `clamp(40px, 14vw, 56px)` |
  | `l` | bis 22 Zeichen, kein Wort über 14 | `clamp(32px, 10vw, 44px)` |
  | `m` | sonst | `clamp(28px, 8vw, 36px)` |

- **Umbruch:** Nach „-“ und „/“ ein `<wbr>`, `text-wrap: balance`, `hyphens: manual`, `overflow-wrap: break-word`. „Hannover-Mergenthaler Weg“ bricht so als „Hannover-“ / „Mergenthaler Weg“.
- **Stadt vorn:** Liegt die Haltestelle in der Stadt der Fahrt, steht im Titel der Name ohne Stadt, „Mergenthaler Weg“, wie auf der Brille (`shortStop`, U-02). In Zeilen und der Suche bleibt der volle Name.
- **Zeilen:** Haltestellennamen brechen auf höchstens zwei Zeilen um (B4), mit `text-wrap: pretty`.
- **Breiten:** geprüft bei 320, 375, 390 und 430 px. Die Leiste unten und das Feld D6 haben keine feste Breite.

### D9: Hauptaktionen oben

- **Kopfleiste:** Verbindungsseite und Seite eines Favoriten bekommen eine Leiste oben, die beim Scrollen stehen bleibt: links der Zurück-Link, rechts „Start ride“ als orange Knopf, mindestens 48 px hoch, Anton 22 px.
- Der Knopf startet die in D1 gewählte Verbindung. Ist keine startbar, ist er grau, und der Hinweis aus B9 steht als eine Zeile direkt unter der Leiste („No connection found“).
- Die orange Leiste „Start ride“ am unteren Rand entfällt. Das ändert B6 aus Paket 3: Orange bleibt bei „Start ride“, nur der Ort wechselt. „Save as favorite“ bleibt ein Knopf unter den Verbindungen.
- **Fahrt:** „End ride“ steht oben rechts im dunklen Kopf, als umrandeter Knopf mit „x“, 44 px hoch. Links daneben der Brillenstatus und die Zeit des letzten Live-Stands, „Glasses on, live 07:42“. Der Knopf unter der Liste entfällt. „Undo“ im Toast bleibt wie heute.
- **„How to ride“** steht auf der Startseite immer unten, nach „Settings“, als Reihe mit vier Symbolen.

## Testentscheidungen

**Was ein guter Test hier ist:** wie in Paket 3. Er prüft Daten, kein HTML und kein CSS.

**Was getestet wird (`phoneview`):**
- `journeyOptions`: Sortierung, Dauer, Linienmarken, Fußweg gesamt, Losgeh-Texte an den Grenzen 1 und 15 min, „Too late to reach“, Marke nur bei alleinigem Vorsprung und nie bei der ersten, Vorwahl der ersten erreichbaren.
- `accessStatus`: drei Lagen an den Grenzen 2 und 0 min, Verspätung im Puffer, „~“ ohne Live-Zeit, Gehzeit mit und ohne Position, nie negativ.
- `journeyProgress`: Anteile summieren sich zu 1, Umstieg als eigener Abschnitt, Füllstand in jeder Phase, „Now“ und „Next“ je Phase, letzte Etappe mit „Get off at“.
- `stopsDigest`: 0, 1 und viele übrige Halte, Einstieg vor und nach der Abfahrt.
- `routeField`: Standort, kein Standort mit und ohne festen Start, gewählter Start, Swap erlaubt oder nicht.
- `titleSize`: die drei Stufen und das lange Wort.
- Keine neue Zeile enthält „·“.

**Was nicht unter vitest läuft:** Umbruch, Größen, Flächen. `npm run shots` vorher (`shots/before`) und nachher bei 375 px. Neue Demo-Zustände: Verbindungen mit drei Zeilen (`&scr=plan`), Puffer knapp (`&scr=ride&at=07:47`), Puffer zu spät (`&miss=1`), langer Name (`&long=1`, Demo-Halt „Hannover-Mergenthaler Weg“).

**Brille:** ändert sich nicht. Ein Lauf im Brillentempo prüft nur, dass ein am Handy gewählter späterer Start die Brille richtig führt.

## Nicht im Umfang

- Eine Karte mit dem Standort und Abbiegehinweise während der Fahrt. Bewusst nicht, auch später nicht: My Stop ist kein Navigationssystem (Entscheidung vom 13.12.2026).
- „How to ride“ nach oben. Es bleibt in allen Lagen der Startseite unten, auch beim ersten Besuch. Das nimmt die Regel „erster Besuch: How to ride oben“ aus Paket 3 (B7) vorerst zurück.
- Verbindungen für eine spätere Abfahrtszeit eingeben („Leave at 18:00“). „Later“ reicht für jetzt.
- Die Wahl einer Verbindung auf der Brille.
- Fahrzeit auf Favoriten auf der Startseite, siehe [favoriten-fahrzeit.md](favoriten-fahrzeit.md).
- Push, Even-Hub-Portal und eine Versionserhöhung.

## Weitere Hinweise

### Arbeitsschritte

Simulator und `npm run check` laufen nie parallel. Alle Schritte berühren `phone` und laufen nacheinander.

| Schritt | Inhalt | Berührt | Fertig, wenn |
|---|---|---|---|
| **S1 (D5, D8)** | ruhigeres Spurt, Titelstufen, Umbruch | Spurt, `phone`, `phoneview` | Tests grün; Shots aller Zustände bei 375 px ohne Kartenrahmen |
| **S2 (D6)** | Feld From/To, `qorigin` und `fromRow` weg | `phoneview`, `phone`, `app` | Tests grün; Startseite, Where to?, New favorite |
| **S3 (D1)** | Verbindungen, Later, gewählte starten | `phoneview`, `phone`, `app` | Tests grün; Shot `plan` mit drei Zeilen und aufgeklappter Wahl |
| **S4 (D3, D7)** | Fortschrittsbalken, Halte zusammengeklappt | `phoneview`, `spurt/ride.ts`, `phone` | Tests grün; Shots aller Fahrtphasen |
| **S5 (D2)** | Gehzeit, Abfahrt, Puffer | `phoneview`, `phone`, `app` | Tests grün; Shots ok, knapp, zu spät |
| **S6 (D4)** | Texte kürzen | `phoneview`, `phone` | Shots verglichen mit `shots/before` |
| **S7 (D9)** | „Start ride“ und „End ride“ oben, Leiste unten weg, „How to ride“ immer unten | `phoneview` mit Tests, `phone`, Spurt | Tests grün; Shots von Verbindung, Favorit und allen Fahrtphasen zeigen die Aktion ohne Scrollen bei 375 × 667 px |

### Offen

- **Puffergrenzen:** 2 min für „ok“ ist eine Annahme. Bei Umstiegen im selben Bahnhof könnte 1 min reichen.
- **Gehgeschwindigkeit:** 1,2 m/s für die Restzeit, oder die Geschwindigkeit, die Transitous für den Fußweg angenommen hat (Dauer durch Länge)? Das Zweite passt besser zur geplanten Zeit.
- **Swap ohne Standort als Ziel:** ob „Your location“ als Ziel überhaupt sinnvoll ist oder „Swap“ dann den letzten Start als Ziel nimmt.
