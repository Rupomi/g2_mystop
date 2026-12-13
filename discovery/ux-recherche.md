# UX-Recherche My Stop (Dezember 2026)

Discovery vom 13. Dezember 2026: Wie lösen andere Apps das Aussteigen, was erwarten Nutzer, und welche kleinen UI- und UX-Schritte bringen My Stop näher an sein Ziel? Es geht um Feinschliff, nicht um neue Funktionen. Ausblicke auf größere Arbeit stehen getrennt am Ende.

Bilder: [inspiration/index.html](inspiration/index.html) im Browser öffnen (Moodboard mit 61 Bildern und Quellen). Die fremden Bilder liegen nur lokal: `discovery/inspiration/` steht im lokalen Git-Ausschluss des Submoduls (`.git/modules/apps/mystop/info/exclude`) und wird nicht gepusht.

## Kurzfassung

1. **Das Grundgerüst stimmt.** Die Stufen „N stops“ → „Get off next“ → „Get off now“ → „Arrived“ entsprechen fast wörtlich Citymapper und Transit, den beiden Apps mit der ausgereiftesten Fahrtbegleitung. Die Brillen-Apps der Community haben gar keine Eskalation. Mit dem Rand-Band, dem `~` für Fahrplanwerte und dem Beleg nach der Fahrt hebt sich My Stop vom Markt ab.
2. **Der größte Hebel ist sichtbares Vertrauen.** Die häufigste Klage über Aussteige-Wecker lautet: „Der Alarm kam zu spät oder gar nicht.“ Ein einziger Ausfall genügt, und Nutzer geben die App auf. My Stop hat die Mechanik dagegen (Live-Daten, Positionsabgleich, Testton, Fahrplan statt GPS im Tunnel). Auf dem Handy ist davon aber zu wenig zu sehen: „live“ wird in der Abfahrtsliste abgeschnitten, und ob die Brille verbunden ist und getragen wird, zeigt die App nirgends.
3. **Zweiter Hebel: die Fahrtansicht auf dem Handy.** Sie sollte das Ziel nennen, den Ausstieg orange markieren (so wie im Logo) und je nach Phase den Wert zeigen, der gerade zählt.
4. **Dritter Hebel: Feinschliff auf der Brille.** Minuten zur Haltestellenzahl, ein kürzerer Puls und im Bus der Hinweis auf den Haltewunschknopf.

## Wie recherchiert wurde

- Vier Recherche-Agenten parallel: spezialisierte Aussteige-Wecker samt Store-Bewertungen, die Fahrtbegleitung großer ÖPNV-Apps, Brillen- und HUD-Gestaltung, visuelle Inspiration.
- Eine eigene Demo-Fahrt im Browser (`?demo=1&at=07:40`, Bus 700 von Am Küchengarten nach Steintor), dabei jede Textänderung des Brillenbands mitgeschrieben. Dazu Screenshots aller Handy-Schritte.
- Dribbble im eingebauten Browser durchgesehen.

**Grenzen der Quellenlage:**

- Mobbin verlangt einen Bezahlplan, Pinterest einen Login.
- Behance und Medium sperren automatische Abrufe, Dribbble ging nur im Browser.
- Reddit und die Bewertungstexte bei Google Play waren nicht lesbar.
- Die Zählung der Beschwerden stützt sich vor allem auf eine japanische App (ツクツク, rund 58 Bewertungen) und rund 40 einzelne Stimmen zu anderen Apps.
- Keine der großen Apps dokumentiert feste Vorlaufzeiten für ihren Aussteigealarm.
- Die Wahrnehmungsforschung zu Pulsieren am Sichtfeldrand ist dünn und teils nur über Suchtreffer gesehen. Werte dazu sind Hypothesen für den Test auf der Brille.

## Was der Markt macht

| Gruppe | Beispiele | Muster | Was daraus für My Stop folgt |
|---|---|---|---|
| Aussteige-Wecker | [Don't Miss the Stop](https://apps.apple.com/us/app/dont-miss-the-stop-gps-alarm/id1457031900), [OmniBuzz](https://apps.apple.com/us/app/omnibuzz-bus-alarm/id1076106050), [ツクツク](https://apps.apple.com/jp/app/id1039751190), [到チャック](https://apps.apple.com/jp/app/id1617118114), [TrainWake](https://apps.apple.com/us/app/trainwake/id6780313876), [HalteWecker](https://www.appgefahren.de/haltewecker-iphone-app-erinnert-euch-ans-aussteigen-402521.html) | GPS-Radius um das Ziel, eine Zahl (Rest-km), lauter Alarm. Besser sind die Apps mit Vorwarnung, etwa 到チャック (5 km und 1 km vorher) oder TrainWake (erst Hinweis, dann laut). Quittieren ist absichtlich schwer, bei TrainWake durch 2 Sekunden Halten. | Schwach unter der Erde und im Hintergrund. My Stop zählt Haltestellen nach Live- und Fahrplanzeiten und ist deshalb im Tunnel robuster. Das sollte die App auch sagen. |
| Große ÖPNV-Apps | [Citymapper](https://developer.apple.com/news/?id=mis6swzt), [Transit GO](https://help.transitapp.com/article/549-how-to-use-go), [Google Maps](https://blog.google/products/maps/never-miss-your-stop-again-step-step-directions-transit-navigation), [DB Navigator](https://www.bahn.de/bahnbusiness/faq/wo-kann-ich-die-benachrichtigungen-zur-reise-aktivieren), [Android 16 Live Updates](https://developer.android.com/about/versions/16/features/progress-centric-notifications) | Phasenmodell (zur Haltestelle gehen, warten, fahren, zum Ziel gehen). Je Phase ein Schnipsel. Zeile 1 nennt Haltestellen und Ziel, Zeile 2 Status und Ankunftszeit. Ein Live-Symbol steht am Minutenwert. | Gleiche Struktur wie My Stop. Zur Haltestellenzahl fehlen heute Minuten oder Ankunftszeit. |
| Brillen und HUD | Android XR ([Design-Prinzipien](https://developer.android.com/design/ui/ai-glasses/guides/foundations/design-principles), [Benachrichtigungen](https://developer.android.com/develop/xr/jetpack-xr-sdk/glasses/notifications/behavior)), Meta Ray-Ban Display, Even-Community: [simple-transit](https://github.com/dragonautilus/simple-transit), Waypoint, SubwayQuickExit, bus-approach-ar | Eine Anzeige erscheint bei einem Statuswechsel und tritt danach zurück. Wenig Text, nie in der Mitte des Blickfelds. | Unter den Community-Apps hat keine eine Alarm-Eskalation, die Nische ist frei. simple-transit ist dicht und nutzt die ganze Fläche. My Stop bleibt mit Absicht im Band unten links. |

**Wortleiter im Vergleich** (Belege: [Citymapper-Bild](inspiration/transit-apps/citymapper-dynamic-island-three-phases.png), [Transit-Bild](inspiration/visual/b-transit-live-activity-get-off-in-stops.png), eigene Demo-Fahrt):

| Moment | Citymapper | Transit | My Stop heute |
|---|---|---|---|
| Unterwegs | „1 stop to Montgomery“ · 2 min / „Arrive 10:04“ | „Get off in 17 stops“ / „You'll arrive at 09:39“ · 39 min | „2 stops · Steintor“ |
| Vorwarnung | „Get off soon“ | „Your stop is next!“ | „Get off next: Steintor“ / „Arrives 07:53“ |
| Jetzt | „Get off now at Montgomery“ / „Best Exit B1“ | „This is your stop!“ | „Get off now“ / „Steintor“, pulsierender Rahmen |
| Danach | „In 80 m · Arrive at …“ | GO beendet sich selbst | „Arrived · Steintor · 07:52“ / „2 hints · 0 inputs · 6 min“, nach etwa 10 s weg |

## Was Nutzer von Aussteige-Weckern erwarten

Grundlage: Store-Bewertungen (iTunes-Feeds), siehe Bericht des Agenten in den Quellen unten. Sortiert nach Häufigkeit.

1. **Alarm zu spät oder gar nicht.** Bei ツクツク rund 20 von 58 Bewertungen, in jeder untersuchten App mindestens ein Stern deswegen. Typisch: Die Meldung kommt, wenn man schon auf dem Bahnsteig steht. Nutzer prüfen eine neue App, indem sie wach bleiben und schauen, ob sie sich meldet.
2. **Untergrund und Tunnel**, vor allem bei GPS-Apps.
3. **Lautstärke:** Der Alarm geht in Musik unter, es gibt keinen eigenen Regler und kein „wird lauter“.
4. **Dauerhafter Standortzugriff wirkt unheimlich**, und die App bricht ab, wenn man sie schließt.
5. **Einrichtung unklar:** Berechtigungen ohne Begründung, die Suche findet die falsche Station.
6. **Werbung und wiederholte Bitten um Bewertung.**

**Lob:** einfach und zuverlässig mit wenigen Tipps. Ein diskreter Kanal (Kopfhörer, Uhr) heißt „nie wieder verpasst“. Einmalkauf statt Abo, keine Werbung.

**Für My Stop:**

- Die Brille ist genau dieser diskrete Kanal.
- Der Beleg („2 hints · 0 inputs“) und der Knopf „Test tone in 10 s“ beantworten die Prüffrage der Nutzer.
- Der Datenschutz ist besser als bei allen untersuchten Apps: Die Position wird nur nahe dem Ziel gebraucht und nie gesendet. Die App sagt das heute nur in der README.

## My Stop heute: Befunde aus der Demo-Fahrt

**Brille** (Band mitgeschrieben, Demo-Uhr 6-fach):

| Phase | Text | Darstellung |
|---|---|---|
| Zugang | „From Am Küchengarten · 07:47 / Bus 700 · Bay 1“ | gedimmt |
| Fahrt | „2 stops · Steintor“ | gedimmt, eine Zeile, ohne Zeit |
| Vorwarnung | „Get off next: Steintor / Arrives 07:53“ | hell, 1-px-Rahmen |
| Alarm | „Get off now / Steintor“ | hell, Rahmen 1↔3 px im Sekundentakt, ein Neuaufbau der Seite pro Sekunde |
| Ankunft | „Arrived · Steintor · 07:52 / 2 hints · 0 inputs · 6 min“ | etwa 10 s, dann Startseite |

- Der Alarm steht laut `ride.ts` ab 45 s vor der Ankunft, bis zum Quittieren oder bis 60 s danach. Über das ganze Fenster pulsiert er. Bei 1–2 Minuten Abstand zwischen Haltestellen folgen Vorwarnung und Alarm dicht aufeinander. Das ist in Ordnung, die Vorwarnung ist dann kurz.
- Dass ein Tippen den Alarm quittiert, steht nirgends im Band. Das zählt, sobald der Handy-Alarm eingeschaltet ist, denn er wiederholt sich alle 8 s bis zur Quittung.

**Handy** (Bilder in [inspiration/my-stop-heute/](inspiration/my-stop-heute/)):

| # | Befund | Bild |
|---|---|---|
| H1 | Abfahrtsliste: „live“ / „timetable only“ und der Steig stehen am Ende der zweiten Zeile und werden bei 375 px abgeschnitten. Das wichtigste Vertrauenssignal fehlt genau dort, wo man wählt. | 03 |
| H2 | Die Überschrift „Bus 700 → Hauptbahnhof/ZOB“ läuft in Anton rechts aus dem Bild. „Hauptbahnhof/Rosenstraße“ wird in der Zeile abgeschnitten. | 04 |
| H3 | Ausstieg wählen: Vier gleiche Karten mit Pin-Symbol. Das Symbol trägt keine Information, und die Reihenfolge als Strecke ist nicht zu sehen. | 04 |
| H4 | Fahrtansicht: Die Kopfzeile heißt „Quick ride“ statt des Ziels. „Changes 0“ belegt ein Drittel der Kennzahlen. Vor dem Einsteigen steht „To go 2 stops“, obwohl dann „fährt in 3 min“ zählt. | 05 |
| H5 | Im Zeitstrahl markiert Orange die aktuelle Position, der Ausstieg sieht aus wie jeder Halt. Das Logo sagt das Gegenteil: Die Route endet am orangen Punkt, deiner Haltestelle. Citymapper färbt das Ziel ebenso. | 05, 08 |
| H6 | Startseite: Die orange Aktionsleiste „Add favorite“ ist bei jedem Besuch das auffälligste Element, auch wenn schon Favoriten da sind. Häufiger ist aber, eine Fahrt zu starten. | 01 |
| H7 | „Departures nearby“ und „Start somewhere else“ haben dasselbe Pfeilsymbol. „Your ride · on this phone only“ enthält Einstellungen. „How to ride“ steht ganz unten, wo Erstnutzer es nicht sehen. | 01, 02 |
| H8 | Letzte Fahrt: Die Kopfzeile nennt „Quick ride“ statt des Ziels. Beide Hinweise tragen dieselbe Minute (07:51), weil sie 45 s auseinander liegen. Nach der Ankunft springt die Seite zum Start, der Beleg liegt unter dem Falz. | 10 |

## Empfehlungen

Sortiert nach Nutzen pro Aufwand. **Politur** heißt Text, Markup oder CSS in bestehendem Code. **Kleine Funktion** heißt neue Logik, die nach CLAUDE.md test-first in ein reines Modul gehört.

### A · Brille

**A1. Ankunftszeit zur Haltestellenzahl** (Politur)
- Heute steht in der Fahrtphase nur „2 stops · Steintor“. Neu kommt eine zweite, gleich gedimmte Zeile dazu: „Arrives 07:53“, bei Verspätung „Arrives 07:55 · +2“.
- Die Zahl der Haltestellen bleibt in Zeile 1 der eine Wert der Seite. Die Uhrzeit beantwortet die zweite Frage beim Blick: Wie lange darf ich noch lesen?
- Belege: Citymapper („1 stop to …“ · 2 min / „Arrive 10:04“), Transit („You'll arrive at 09:39 · 39 min“), simple-transit auf der G2 („Exit at Bern in 23'“).
- Ort: `renderRide`, Fall `ride` in `app.ts`. Mit `text.ts` auf 324 px prüfen.

**A2. Puls kurz halten, dann ruhig** (Politur, Hardware-Test nötig)
- „Get off now“ pulsiert die ersten etwa 6–8 s, danach steht der Rahmen ruhig auf 3 px. Ein zweiter kurzer Puls kommt bei einem neuen Ereignis: Die Position meldet „an der Haltestelle“ oder die Ankunftszeit ist erreicht.
- Belege:
  - Aufmerksamkeit fängt vor allem das plötzliche Erscheinen und der Sprung in der Helligkeit, Dauerbewegung weniger (Yantis und Jonides, Franconeri und Simons 2003).
  - Android XR lässt Statuswechsel erscheinen und danach zurücktreten.
  - Heute sind es rund 100 Neuaufbauten der Seite pro Alarm, je etwa 165 ms (platform.md, Motion). Die README führt das schon unter „Not yet done“.
- Auf der Brille prüfen, ob der ruhige 3-px-Rahmen im Augenwinkel reicht.

**A3. Haltewunsch im Bus** (Politur)
- Ist die Etappe ein Bus, sagt die Vorwarnung zusätzlich „Press stop“, zum Beispiel „Get off next: Steintor / Press stop · arrives 07:53“.
- In deutschen Bussen hält das Fahrzeug an vielen Haltestellen nur auf Wunsch. Ein Aussteige-Alarm, der das verschweigt, lässt Nutzer die Haltestelle trotzdem verpassen.
- Beleg: Die G2-App Waypoint fragt an dieser Stelle „Halteknopf gedrückt?“ ab.
- Für Straßenbahnen gilt das je nach Betrieb. Für den Anfang reicht der Modus `BUS`.

**A4. Quittung sichtbar machen, wenn das Handy mitklingelt** (Politur)
- Nur bei eingeschaltetem Ton oder Vibration bekommt „Get off now“ eine dritte Zeile „Press: got it“. Sonst bleibt der Alarm zweizeilig.
- Belege: patterns.md („One footer line names what tap and double tap do right now“), TrainWake („Hold for 2 seconds to dismiss“), Metro North („Arrived“-Knopf).
- Offen: Der Beleg zählt Eingaben vor der Ankunft. Eine Quittung sollte dort nicht als „Eingabe“ zählen, sonst bestraft der Beleg das richtige Verhalten.

**A5. Bewusst so lassen**
- Die Wortleiter, die Platzierung unten links, der Beleg auf der Brille und das Verschwinden nach etwa 10 s werden von der Recherche bestätigt.
- „Get off next“ ist genauer als Citymappers „Get off soon“ und bleibt.

### B · Handy

**B1. Live oder Fahrplan sichtbar machen, ohne Abschneiden** (Politur, `phone.ts` Abfahrtszeilen)
- Abfahrten nach Haltestelle gruppieren, Kopf zum Beispiel „Am Küchengarten · 2 min walk“. Weg und Haltestelle müssen dann nicht in jeder Zeile stehen.
- Jede Zeile zeigt: Linie und Ziel, rechts groß die Minuten bis zur Abfahrt in Anton („7 min“), daneben ein kleines Live-Symbol oder `~`. Darunter „07:47 · Bay 1“.
- Belege:
  - Citymapper setzt das Live-Symbol direkt an den Minutenwert.
  - Abfahrtstafeln nutzen feste Spalten: Linie, Zeit, Ziel, Gleis ([Zürich HB](inspiration/visual/e-splitflap-zurich-hb-board.jpg)).
  - Im Konzept [ding](inspiration/visual/dribbble-transit-live-arrivals.png) trägt eine große Zahl in Display-Schrift die Seite.

**B2. Fahrtansicht: Ziel, oranger Ausstieg, Wert je Phase** (Politur)
- Titel: das Ziel („Steintor“), „Quick ride“ wird zur Unterzeile.
- Zeitstrahl: Der Ausstieg bekommt den orangen Punkt aus dem Logo. Die aktuelle Position wird ein anthrazitfarbener Marker. Vergangene Halte werden grau.
- Kennzahlen je Phase:
  - vor dem Einsteigen „Leaves in 3 min“
  - an Bord „N stops“
  - „Changes“ nur, wenn es Umstiege gibt
- Belege: [Citymapper](inspiration/transit-apps/citymapper-dynamic-island-three-phases.png) (Ziel als oranger Endpunkt), [ding](inspiration/visual/dribbble-transit-live-arrivals.png) („You“ als einziger farbiger Punkt), Transit („Get off in N stops“ als Titel), das eigene Logo.

**B3. Zeigen, ob die Brille verbunden ist** (kleine Funktion)
- Das SDK meldet `onDeviceStatusChanged` mit `connectType`, `isWearing` und `batteryLevel` (`index.d.ts`, Zeile 1483). My Stop nutzt das noch nicht.
- Auf der Fahrtansicht eine Zeile wie „Glasses connected · 64 %“.
- Bei Trennung oder abgesetzter Brille während einer Fahrt eine deutliche Meldung auf dem Handy: „Glasses off – turn on the phone alert“.
- Das zielt direkt auf die häufigste Klage, den ausgebliebenen Alarm. Die Wecker-Studie zeigt außerdem: Eine sichtbare Rückmeldung, dass die App noch arbeitet, schafft Vertrauen.
- Vor dem Bau die Typings lesen und auf Hardware prüfen, ob das Ereignis bei gesperrtem Handy ankommt.

**B4. Überläufe beheben** (Politur, eher Fehler)
- Lange Haltestellennamen in Überschriften umbrechen oder kleiner setzen: H2-Klasse, `overflow-wrap: anywhere` oder eine Größenstufe für lange Titel.
- Untertitel auf der Startseite so kürzen, dass sie bei 375 px ganz passen, zum Beispiel „Type a destination“ statt „Type a destination · plans from here“.

**B5. Ausstieg als Linie wählen** (Politur bis mittel)
- Die Liste „Get off at“ mit derselben Zeitstrahl-Komponente zeichnen wie die Fahrt: Punkte, Zeiten links, Haltestellenzahl rechts. Tippen auf den Halt startet die Fahrt.
- Belege: [Transit](inspiration/visual/a-transit-itinerary-leg-bars-and-timeline.png) und [WhatWhereVacay](inspiration/visual/dribbble-journey-timeline-ui.png). Das zweite liegt sehr nah an Spurt: warmweiß, dunkle Linie, Orange nur für den kritischen Moment, „Times: ÖBB timetable“ als Fußnote.

**B6. Orange für „deine Haltestelle“ reservieren** (Politur, mit Rupomi abstimmen)
- Die orange Aktionsleiste „Add favorite“ nur zeigen, solange es keinen Favoriten gibt. Danach wird sie eine ruhige letzte Zeile der Favoritenliste.
- So bleibt Signalorange dem Ziel und dem Moment des Losfahrens vorbehalten.
- Das ist eine Verschiebung, kein Umbau von Spurt. Weil Spurt gemeinsames Design ist, trotzdem vorher besprechen.

**B7. Kleinigkeiten** (Politur)
- Eigene Symbole für „Departures nearby“ (Abfahrtstafel) und „Start somewhere else“ (Start ändern).
- „Your ride · on this phone only“ umbenennen in „On this phone“ oder „Settings“.
- „How to ride“ oben zeigen, solange es weder Favoriten noch eine letzte Fahrt gibt.
- Letzte Fahrt mit Zielnamen. Die Hinweise relativ zur Ankunft zeigen („Get off next · 2 min before“) statt zweimal 07:51.
- Nach der Ankunft für ein paar Minuten den Beleg oben auf der Startseite zeigen.

**B8. Stärken dort sagen, wo die Sorge entsteht** (Politur, Text)
- An der Stelle, wo nach dem Standort gefragt wird, und in „How to ride“ je ein Satz:
  - „Location is checked on this phone near your stop, never sent.“
  - „Counts stops by live times, so tunnels don't matter.“
- Beides beantwortet die Klagen Nummer 2 und 4. Kein Wettbewerber kann das von sich sagen.

### C · Ausblick: bewusst nicht jetzt (Funktionen)

- **Automatisch scharf schalten auf Pendelstrecken** (ツクツク, TrainWake): Ein Favorit erkennt Strecke und Richtung und startet selbst. Das löst „vergessen einzuschalten“.
- **Ausgang- oder Wagenempfehlung** (Citymapper „Best Exit“, SubwayQuickExit): Transitous liefert dafür keine Daten.
- **Weg vom Ausstieg zum Ziel** (Citymapper „In 80 m · Arrive at …“): Heute gibt es Gehschritte nur auf dem Weg zur ersten Haltestelle (F-35).
- **Warnung bei falscher Richtung** (到チャック): passt zum bestehenden Fall der verpassten Verbindung.
- **Getrennte Lautstärke und Kopfhörer-Alarm** für den Handy-Alarm, sobald der nicht mehr experimentell ist.
- **Sperrbildschirm-Widget oder Live Activity:** Aus der WebView der Even-App nicht möglich, also kein Thema.

## Beitrag zu den offenen Specs

**[favoriten-fahrzeit.md](../specs/favoriten-fahrzeit.md), „Was ist der eine Wert?“**
- Die großen Apps führen mit der Frage „Wann muss ich los?“: Transit „Go in 2 minutes“, Citymapper „Leave now, arrive 18:34“. Die Ankunftszeit steht überall in der zweiten Zeile.
- Vorschlag fürs Band: Zeile 1 „Work · Steintor“, Zeile 2 „Leaves in 8 min · arr 08:12“.
- Bewertet wird bei den Weckern der Favorit mit einem Tipp, gleich wie viele es sind. Der Wert lohnt sich also schon bei einem Favoriten.

**[gehzeit.md](../specs/gehzeit.md):** Die Recherche bringt dazu nichts Neues. Citymapper behandelt den Weg zur Haltestelle als eigene Phase mit Countdown. My Stop tut das bereits (Zugang, F-35).

## Offen für den Test auf der Brille

- Fällt ein ruhiger 3-px-Rahmen nach kurzem Puls im Augenwinkel genug auf (A2)?
- Passen „Press stop · arrives 07:53“ und „Arrives 07:55 · +2“ mit den Firmware-Metriken in 324 px (A1, A3)?
- Kommt `onDeviceStatusChanged` an, während das Handy gesperrt ist und die Fahrt im Hintergrund läuft (B3)?
- Unterscheiden sich die Helligkeitsstufen gedimmt und hell auf dem Glas so klar wie im Simulator?

## Quellen und Material

- Bilder und je Ordner eine `quellen.md` mit Bild- und Seiten-URL: `inspiration/alarm-apps/`, `transit-apps/`, `glasses-hud/`, `visual/`, eigene Screenshots in `my-stop-heute/`.
- Wichtigste Einzelquellen:
  - Citymapper Live Activity: [Apple Developer News](https://developer.apple.com/news/?id=mis6swzt), [Citymapper Lock Screen](https://citymapper.com/i/2553/citymapper-introduces-ios-lock-screen-navigation)
  - [Transit GO, Hilfe](https://help.transitapp.com/article/549-how-to-use-go)
  - [Android 16 Live Updates](https://developer.android.com/about/versions/16/features/progress-centric-notifications)
  - Review-Feed ツクツク: [iTunes JP](https://itunes.apple.com/jp/rss/customerreviews/id=1039751190/sortby=mostrecent/json)
  - Community-Liste [awesome-even-realities-g2](https://github.com/pangoleen/awesome-even-realities-g2) (simple-transit, Waypoint, SubwayQuickExit, bus-approach-ar)
  - [SNCF-Konzept zum Umsteigepuffer](https://dribbble.com/shots/27779213-SNCF-Connect-Train-UX-Transfer-Timeline-A-B-Test) und [WhatWhereVacay-Zeitstrahl](https://dribbble.com/shots/27853043-Journey-Timeline-UI-WhatWhereVacay) auf Dribbble
