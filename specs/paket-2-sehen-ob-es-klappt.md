# Paket 2: Sehen, ob es klappt

Status: gebaut am 13.12.2026, nicht committet. Im Simulator gesehen, auf der Brille noch nicht (siehe „Stand nach dem Bau“). Herkunft: [discovery/ux-recherche.md](../discovery/ux-recherche.md) (Runde 1), [discovery/runde-2-wecker.md](../discovery/runde-2-wecker.md) (Runde 2) und [discovery/runde-3-alarmkanaele.md](../discovery/runde-3-alarmkanaele.md) (Runde 3). Visuell im Design-Canvas „My Stop: UX-Änderungen“: Seite Brille (Aussteige-Leiter), Seite Handy (Abfahrten, Fahrt, Texte), Seite Discovery.

Umfang: **B1, B3, A2, A4, C6**. Die IDs sind dieselben wie im Canvas.

Voraussetzung: [Paket 1](paket-1-sicher-aussteigen.md) ist gebaut und committet. Dieses Paket baut auf dem Fahrtband (`band`), dem Hinweis C2 und den Datenmodellen in `phoneview` auf.

## Problem

Paket 1 sorgt dafür, dass der Alarm am richtigen Halt kommt. Ob er auch ankommt und wie sehr man ihm trauen darf, sieht man weiter nicht:

- **Live oder Fahrplan ist versteckt:** In den Abfahrten steht „live“ oder „timetable only“ am Ende einer langen Zeile und wird bei 375 px abgeschnitten. Genau beim Wählen fehlt das wichtigste Vertrauenssignal.
- **Getrennte Brille bleibt unbemerkt:** Reißt die Verbindung zur Brille ab, zeigt das Handy nichts. Der Alarm erscheint dann nirgends.
- **Der Rahmen pulsiert zu lange:** „Get off now“ pulsiert bis zu 105 s lang jede Sekunde. Das sind rund 100 Neuaufbauten der Seite. Dauerbewegung fällt weniger auf als das plötzliche Erscheinen.
- **Die Quittung steht nirgends:** Ein Druck beendet den Alarm und den Ton des Handys. Die Brille sagt das nicht.
- **Hartes „now“ ohne Grundlage:** Fährt die App nur nach Fahrplan und bestätigt keine Position die Ankunft, sagt die Brille trotzdem „Get off now“. Ein verspäteter Bus weckt dann einen Halt zu früh.

## Lösung

- **B1, Abfahrten nach Haltestelle:** Die Seite heißt „Departures“. Die Abfahrten stehen unter ihrer Haltestelle, die Minuten bis zur Abfahrt groß rechts. Ein „~“ vor der Zahl heißt nur Fahrplan, jede andere Zeit ist live.
- **B3, Brillenstatus:** Die Fahrtansicht sagt „Glasses connected“. Reißt die Verbindung während einer Fahrt ab, erscheint unter dem Kopf eine Meldung mit dem Knopf „Turn on tone“.
- **A2, kurzer Puls:** Der Rahmen pulsiert 8 s lang und steht dann fest auf 3 px. Bei der Ankunft pulsiert er noch einmal 4 s.
- **A4, Quittung:** Klingelt das Handy mit, bekommt „Get off now“ die dritte Zeile „Press: got it“.
- **C6, „Soon“ statt „now“:** Ohne Live-Zeiten und ohne bestätigende Position sagt die Brille „~ Soon: Steintor“ statt „Get off now“.

## Nutzergeschichten

1. Als Fahrgast an einer Haltestelle möchte ich die Minuten bis zur Abfahrt groß lesen, damit ich ohne Rechnen weiß, ob ich die Abfahrt schaffe.
2. Als Fahrgast möchte ich an der Zahl selbst sehen, ob sie nur aus dem Fahrplan kommt, damit ich weiß, wie sehr ich ihr trauen kann.
3. Als Fahrgast mit zwei Haltestellen in der Nähe möchte ich die Abfahrten je Haltestelle gruppiert sehen, damit ich zuerst entscheide, wohin ich gehe.
4. Als Fahrgast möchte ich den Fußweg einmal im Kopf der Gruppe lesen, damit die Zeilen kurz bleiben und nichts abgeschnitten wird.
5. Als Fahrgast möchte ich Linie, Ziel, Abfahrt und Steig in jeder Zeile an derselben Stelle finden, damit ich die Liste wie eine Abfahrtstafel überfliege.
6. Als Fahrgast im Rollstuhl möchte ich weiter in jeder Zeile sehen, ob das Fahrzeug einen Rollstuhlplatz hat, damit die neue Zeile nichts verliert.
7. Als Fahrgast ohne Netz, ohne Standort oder ohne Abfahrten möchte ich die bisherigen Meldungen sehen, damit die leeren Zustände vertraut bleiben.
8. Als Fahrgast möchte ich in der Fahrtansicht lesen, dass die Brille verbunden ist, damit ich das Handy wegstecken kann.
9. Als Fahrgast, dessen Brille die Verbindung verliert, möchte ich das auf dem Handy sofort sehen, damit ich nicht auf einen Alarm warte, der nirgends erscheint.
10. Als Fahrgast mit getrennter Brille und ausgeschaltetem Ton möchte ich den Ton mit einem Tipp einschalten, damit das Handy einspringt.
11. Als Fahrgast mit getrennter Brille und eingeschaltetem Ton möchte ich lesen, dass das Handy piept, damit ich weiß, dass ich nichts tun muss.
12. Als Fahrgast, dessen Brille kurz die Verbindung verliert und wiederfindet, möchte ich keine aufblitzende Meldung, damit ein Wackler mich nicht erschreckt.
13. Als Fahrgast, dessen Brille die Trageerkennung ausgeschaltet hat, möchte ich keine Meldung „nicht getragen“, damit die App nichts behauptet, was sie nicht weiß.
14. Als Fahrgast möchte ich, dass „Get off now“ beim Erscheinen auffällt und danach stehen bleibt, damit ich es bemerke und nicht von Dauerflackern abgelenkt werde.
15. Als Fahrgast möchte ich bei der Ankunft noch einmal einen kurzen Puls, damit ich den Moment des Aussteigens nicht verpasse.
16. Als Fahrgast, dessen Handy mitklingelt, möchte ich auf der Brille lesen, dass ein Druck den Alarm beendet, damit ich den Ton abstellen kann.
17. Als Fahrgast ohne Handy-Ton möchte ich keinen Hinweis auf eine Quittung, damit das Band zweizeilig bleibt.
18. Als Fahrgast möchte ich, dass der quittierende Druck im Beleg nicht als Eingabe zählt, damit der Beleg das richtige Verhalten nicht bestraft.
19. Als Fahrgast auf einer Linie ohne Live-Zeiten und ohne Standort möchte ich „Soon“ statt „now“ lesen, damit ich selbst auf die Haltestellen achte.
20. Als Fahrgast möchte ich, dass aus „Soon“ ein „Get off now“ wird, sobald meine Position die Ankunft bestätigt, damit der harte Alarm kommt, wenn er belegt ist.
21. Als Fahrgast möchte ich auf dem Handy dieselbe Aussage wie auf der Brille sehen, damit die zwei Anzeigen sich nicht widersprechen.
22. Als Fahrgast möchte ich, dass der Ton des Handys auch bei „Soon“ kommt, damit ich lieber zu früh als gar nicht geweckt werde.
23. Als Fahrgast nach einem neu geladenen Handy-Fenster möchte ich keinen zweiten langen Puls, damit ein Neuladen den Alarm nicht wiederholt.
24. Als Mitentwickler (Rupomi) möchte ich die neue Abfahrtszeile als Spurt-Komponente sehen, damit ich sie mittragen oder zurückdrehen kann.

## Umsetzungsentscheidungen

### Gestaltungsregeln

Es gelten die Gestaltungsregeln aus Paket 1, Abschnitt „Gestaltungsregeln“. Dazu kommt die Regel aus dem Artboard „Texte: was gestrichen ist“: Ein Text bleibt nur, wenn ohne ihn etwas fehlt. Er wiederholt weder Titel noch Knopf noch die Zeile daneben.

### Module und Nähte

- **Fahrtband (`band`):** A2, A4 und der Brillenteil von C6. Das Band entscheidet Rahmen, Zeilenzahl und Wortlaut aus Fahrt, Fahrtansicht und Zeit. Der Kontext verliert `pulse` und bekommt `tone`.
- **Fahrtlogik (`ride`):** C6 bekommt in der Fahrtansicht (`rideState`) ein Feld, das sagt, ob der Alarm nur auf dem Fahrplan beruht. Dazu kommt der Zeitpunkt, ab dem der Alarm als hart gilt.
- **Handy-Daten (`phoneview`):** B1 nutzt `departureRows` und `byStop`, die schon vorbereitet sind. Der Live-Block bekommt den Zustand „Soon“.
- **Alarm (`alert`):** Die Funktion aus C2 wird zu einer Funktion, die aus Ton-Einstellung, letztem Tonergebnis und Verbindung genau eine Meldung liefert.
- **Brille (`glasses`):** Sie abonniert als einziges Modul den Gerätestatus des SDK und reicht nur die Verbindung weiter.

### B1: Abfahrten nach Haltestelle

- Der Titel der Seite ist „Departures“. Untertitel und der Kopf „Next departures“ mit „Soonest first“ entfallen.
- **Gruppen:** Je Haltestelle eine Gruppe. Der Kopf nennt die Haltestelle und rechts den Fußweg, „2 min walk“. Ohne Fußweg, etwa bei gewähltem Start, steht nur der Name.
- **Reihenfolge:** Gruppen nach Fußweg aufsteigend, bei gleichem Fußweg nach der frühesten Abfahrt. In der Gruppe nach Abfahrt.
- **Zeile:**
  - Links die Linie als dunkle Marke mit dem Symbol des Verkehrsmittels.
  - In der Mitte das Ziel. Es bricht um und wird nie abgeschnitten.
  - Darunter Abfahrt und Steig, „07:47, Bay 1“. Ohne Steig steht nur die Zeit. Ist „Wheelchair“ eingeschaltet, folgt der Rollstuhlplatz wie heute, „07:47, Bay 1, wheelchair space“.
  - Rechts die Minuten bis zur Abfahrt in Anton 34 px mit kleinem „min“. Die Zahl und „min“ stehen in jeder Zeile an derselben Stelle.
- **Live:** Kommt die Zeit nur aus dem Fahrplan, steht ein gedämpftes „~“ direkt vor der Zahl. Das ist dasselbe Zeichen wie auf der Brille. Live-Zeiten tragen kein Zeichen.
- **Legende:** Unter der Liste steht „~ timetable only“, aber nur, wenn mindestens eine Zeile ein „~“ trägt.
- **Unter einer Minute** steht „0 min“. Ein eigenes Wort dafür gibt es nicht.
- **„Start somewhere else“** steht als Zeile ohne Abschnittskopf und ohne Unterzeile unter der Liste. Mit gewähltem Start heißt sie „From Leinaustraße“ mit der Unterzeile „Tap to change“.
- **Leere Zustände** (Laden, kein Netz, Standort aus, keine Abfahrt) bleiben im Wortlaut wie heute.
- **Spurt:** Die Abfahrtszeile wird eine kleine neue Komponente aus vorhandenen Tokens. Der Gruppenkopf nutzt den vorhandenen Listenkopf in einer kleineren Stufe.

### B3: Brillenstatus auf dem Handy

- `glasses` abonniert `onDeviceStatusChanged` und übersetzt den Status in drei eigene Werte: `connected`, `disconnected`, `unknown`. Vor dem ersten Ereignis gilt `unknown`.
- **Nur die Verbindung zählt.** `isWearing` wird nicht ausgewertet: Ist die Trageerkennung ausgeschaltet, meldet die Brille dauerhaft „nicht getragen“ (platform.md). Der Akkustand wird nicht gezeigt.
- **Statuszeile:** Bei `connected` steht im dunklen Kopf der Fahrtansicht klein „Glasses connected“. Bei `unknown` und bei `disconnected` steht dort nichts.
- **Meldung:** Ist die Brille während einer Fahrt länger als 10 s `disconnected`, erscheint direkt unter dem Kopf eine Spurt-Meldung in der Fehlerfarbe. Sie gilt von der Phase `access` bis vor `arrived`.
- **Eine Meldung statt zwei.** Die Meldung ersetzt den Hinweis C2. Die Funktion in `alert` liefert genau einen Zustand:

  | Verbindung | Ton | Titel | Text | Knopf |
  |---|---|---|---|---|
  | getrennt | aus | „Glasses disconnected“ | „Your stop alert will not show.“ | „Turn on tone“ |
  | getrennt | an, blockiert | „Glasses disconnected“ | „Your stop alert will not show.“ | „Allow tone“ |
  | getrennt | an | „Glasses disconnected“ | „The phone beeps instead.“ | – |
  | getrennt | an, Web-Audio fehlt | „Glasses disconnected“ | „Your stop alert will not show.“ | – |
  | verbunden oder unbekannt | beliebig | die Zustände aus C2 | | |

- Die Knöpfe heißen wie in C2 und tun dasselbe. Nach „Turn on tone“ bleibt die Meldung stehen und wechselt in die dritte Zeile der Tabelle.
- Die App schaltet den Ton nie selbst ein. Sie ändert keine Einstellung ohne Tipp.
- Kommt die Verbindung zurück, verschwindet die Meldung sofort.
- Beim Start fragt `glasses` den Status einmal ab, danach folgt es den Ereignissen.
- **Demo:** Der Schalter `&glasses=off` meldet eine getrennte Brille, damit der Zustand ohne Hardware zu sehen ist. Ohne ihn gilt die Brille im Simulator als verbunden, weil der Simulator keinen Gerätestatus meldet.

### A2: Kurzer Puls, dann fester Rahmen

- Der Rahmen von „Get off now“ wechselt in den ersten 8 s jede Sekunde zwischen 1 px und 3 px und steht danach fest auf 3 px.
- Ab der Ankunftszeit des Ausstiegs pulsiert er noch einmal 4 s und steht wieder fest.
- Das Band rechnet die Rahmenstärke aus der Zeit: seit Beginn des Alarms und seit der Ankunft. `app` liefert keinen Takt mehr.
- Weil die Stärke aus Zeiten folgt, wiederholt ein neu geladenes Handy-Fenster den Puls nicht.
- Der Puls zählt in echten Sekunden, auch wenn die Demo-Uhr sechsfach läuft.
- Das sind rund 13 Neuaufbauten statt rund 100. Bei etwa 165 ms je Neuaufbau sinkt die Sendezeit von geschätzt 16,5 s auf etwa 2,1 s (platform.md, Motion).
- Der Ton des Handys wiederholt sich wie heute alle 8 s bis zur Quittung.

### A4: Quittung sichtbar

- Klingelt das Handy mit, bekommt „Get off now“ die dritte Zeile „Press: got it“. Das gilt, wenn der Ton eingeschaltet und der letzte Versuch weder blockiert noch ohne Web-Audio war.
- Ohne Ton bleibt das Band zweizeilig.
- Der Druck beendet den Alarm wie heute.
- Der quittierende Druck zählt nicht mehr als Eingabe im Beleg. Die Entscheidung, welche Geste in welcher Phase zählt, wandert aus `app` in eine kleine reine Funktion.
- Bei „Soon“ (C6) gilt dasselbe: Mit Ton steht „Press: got it“ in Zeile 3.

### C6: Ohne Live-Zeiten kein hartes „now“

- **Bedingung:** Die Phase ist `alarm`, die Etappe hat keine Live-Zeiten oder die Daten waren beim Beginn des Alarms älter als 90 s, und keine Position hat die Nähe zum Ausstieg gemeldet. Die Fahrtansicht trägt dafür das Feld `soon`.
- Veralten die Daten erst während des Alarms, bleibt „Get off now“ stehen und bekommt wie heute das „~“. Ein Alarm fällt nie von „now“ auf „Soon“ zurück.
- **Brille:** Zeile 1 „~ Soon: Steintor“, Zeile 2 „Arrives 07:53“. Das „~“ steht vorn, wie in allen anderen Zeilen des Bands. Der Rahmen ist 1 px wie bei der Vorwarnung und pulsiert nicht.
- **Wechsel zu hart:** Sobald die Position die Nähe zum Ausstieg meldet, gilt der Alarm als hart. Dann steht „Get off now“ mit dem Puls aus A2. Der Puls zählt ab diesem Wechsel.
- **Handy:** Im Kopf der Fahrtansicht steht an der Stelle von „Get off now“ in derselben Größe „Get off soon“, in Warmweiß statt Orange. Zeile 2 bleibt „Arrives 07:53“. Die Meldung „Timetable only“ darunter bleibt wie heute.
- **Ton:** Das Handy spielt den Alarmton wie beim harten Alarm. Lieber zu früh als gar nicht.
- **Beleg:** Der Beleg schreibt, was die Brille gezeigt hat, also „Soon: Steintor“. Wird der Alarm danach hart, ist das ein eigener Hinweis.
- **Demo:** Der Schalter `&timetable=1` fährt eine Linie ohne Live-Zeiten und ohne Position.
- Die Discovery-Seite des Canvas schrieb das „~“ ans Ende. Vorn ist die Schreibweise des Bands und gilt.

## Testentscheidungen

**Was ein guter Test hier ist**
- Er prüft äußeres Verhalten: welche Zeilen, welcher Rahmen, welche Meldung und welche Abfahrtsgruppen bei gegebener Fahrt, Uhrzeit und Verbindung herauskommen.
- Er prüft kein HTML und keine privaten Hilfsfunktionen.

**Was getestet wird**
- **`band`:**
  - A2: Rahmen je Sekunde in den ersten 8 s, danach fest, zweiter Puls ab der Ankunft, danach fest.
  - A4: dritte Zeile nur mit Ton, zwei Zeilen ohne.
  - C6: „~ Soon: Steintor“ bei Fahrplan ohne Position, „Get off now“ mit Position, „Get off now“ mit Live-Zeiten.
  - Jede neue Zeile passt in 324 px, gemessen mit den Metriken aus `text`.
- **`ride`:** das neue Feld der Fahrtansicht für alle Kombinationen aus Live, veraltet und Position. Dazu die Funktion, welche Geste als Eingabe zählt.
- **`alert`:** alle Zeilen der Tabelle aus B3 und die vier Zustände aus C2 als Regression.
- **`phoneview`:** Gruppen und Reihenfolge der Abfahrten, „~“ je Zeile, Legende nur bei Bedarf, Zeile ohne Steig, Zeile mit Rollstuhlplatz. Dazu der Live-Block „Get off soon“.

**Vorbilder im Code**
- Die Tests des Fahrtbands aus Paket 1 und der Trip-Baukasten der Fahrtlogik.
- Die Tests in `phoneview` für die vorbereiteten Abfahrtsdaten.

**Simulator**
- Jeder Schritt mit Wirkung auf die Brille läuft im Brillentempo (`npm run simulate:demo`). A2 wird dort über den ganzen Alarm beobachtet.
- Die Handy-Ansichten werden mit `npm run shots` vor und nach der Änderung verglichen. Neue Zustände: Abfahrten mit zwei Haltestellen, Fahrt mit `&glasses=off`, Fahrt ohne Live-Zeiten und ohne Standort.

**Was nur die Hardware zeigt**
- Ob der feste 3-px-Rahmen nach dem Puls im Augenwinkel auffällt (A2).
- Ob `onDeviceStatusChanged` ankommt, während das Handy gesperrt ist (B3). Kommt es nicht an, sieht man die Meldung erst beim Entsperren.
- Ob 10 s Wartezeit vor der Meldung zu den Wacklern der Verbindung passen (B3). Die Zahl ist geschätzt.
- Die Schriftbreite der Firmware für „~ Soon: Steintor“ und „Press: got it“.

## Nicht im Umfang

- Der Beleg zählt Hinweise auch dann, wenn die Brille getrennt war. Das zu ändern, berührt das Konzept des Belegs und braucht Rupomis Entscheidung.
- Die Ideen aus Runde 3 für die Brille: erst leer und dann Alarm, Rahmen um das ganze Bild, Blinken über Text. Sie folgen nach den Gerätetests.
- Ein längerer oder höherer Alarmton und ein Bestätigungston beim Fahrtstart. Das steht im Entwurf [kanaltest.md](kanaltest.md) und in Runde 3.
- Trageerkennung und Akkustand in der Statuszeile.
- **B4 bis B9.** Das ist [Paket 3](paket-3-handy-aufraeumen.md).
- **C3, C4, C5** und A6 (Fortschritt als Zeichenlinie auf der Brille). Das kommt später.
- Push, Even-Hub-Portal und eine Versionserhöhung.

## Weitere Hinweise

### Arbeitsschritte und Koordination

Simulator und `npm run check` laufen nie parallel. Jeder Schritt wird test-first gebaut.

| Welle | Schritt | Berührt | Fertig, wenn |
|---|---|---|---|
| 1 | **S1 (A2, A4, C6 Brille)** | `band` mit Tests, `ride` (Fahrtansicht, Eingabenzählung), `app` (Kontext des Bands) | Tests grün; im Simulator im Brillentempo pulsiert der Rahmen 8 s und steht dann; mit Ton erscheint „Press: got it“ |
| 1 | **S2 (B1)** | `phoneview`, `phone` (Abfahrten), Spurt-Komponente | Tests grün; `npm run shots` zeigt die Abfahrten gruppiert, mit „~“ und ohne abgeschnittene Zeile bei 375 px |
| 2 | **S3 (B3, C6 Handy)** | `glasses` (Gerätestatus), `alert` mit Tests, `phoneview` (Live-Block), `phone` (Fahrtansicht), `demo` (Schalter) | Tests grün; Screenshots für „Glasses connected“, die Meldung in drei Zuständen und „Get off soon“ |

- S1 und S2 teilen keine Datei und können parallel gebaut werden.
- S3 berührt `phoneview` und `phone` wie S2 und läuft danach.
- Commits entstehen im Submodul je Schritt, sobald der Nutzer sie freigibt. Push nur nach Rückfrage.

### Stand nach dem Bau

- `npm run check -w my-stop` ist grün, 115 Tests.
- **Im Simulator im Brillentempo gesehen:** Der Rahmen pulsiert 8 s, steht, pulsiert bei der Ankunft 4 s und steht wieder. Mit Ton steht „Press: got it“ in Zeile 3. Ein Druck beendet den Alarm, der Beleg zählt danach „0 inputs“.
- **In Screenshots gesehen** (`shots/paket2/`): Abfahrten nach Haltestelle, „Glasses disconnected“ mit und ohne Ton, „~ Soon: Steintor“ auf der Brille und „Get off soon“ auf dem Handy, „Glasses connected“ im Kopf.
- **Nicht gesehen:** die Abfahrten mit zwei Haltestellen und bei 375 px Breite (die Demo hat eine Haltestelle, der Simulator ist 480 px breit), die Meldung mit blockiertem Ton, der Wechsel von „Soon“ zu „Get off now“ durch die Position. Diese Fälle decken nur die Tests.
- **Sendezeit:** geschätzt, nicht auf der Brille gemessen. Zwölf Wechsel des Rahmens je Alarm.
- **Offen auf der Brille:** alles unter „Was nur die Hardware zeigt“.

### Zahlen und Belege

- 8 s und 4 s Puls folgen dem Vorschlag „6 bis 8 s“ aus Runde 1. Belegt ist, dass plötzliches Erscheinen stärker auffällt als Dauerbewegung (Yantis und Jonides; Franconeri und Simons 2003). Die genaue Dauer ist nicht belegt.
- Die 165 ms je Neuaufbau stammen aus platform.md und einem Lauf mit einer anderen App. Auf der Brille mit My Stop gemessen sind sie nicht.
- Die 10 s vor der Trennungsmeldung sind eine Schätzung.
- B3 zielt auf die häufigste Klage über Aussteige-Wecker, den ausgebliebenen Alarm (Runde 2).
