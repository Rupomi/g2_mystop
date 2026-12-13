# Paket 3: Das Handy aufräumen

Status: gebaut am 13.12.2026, nicht committet. B6 ist mitgebaut und wartet vor dem Push auf Rupomis Zustimmung (siehe „Stand nach dem Bau“). Herkunft: [discovery/ux-recherche.md](../discovery/ux-recherche.md) (Runde 1, Befunde H2, H3, H6, H7, H8) und die Durchsichten vom 13.12.2026. Visuell im Design-Canvas „My Stop: UX-Änderungen“, Seite Handy: Startseite, Ausstieg, Favorit, Klickwege, Texte.

Umfang: **B4, B5, B6, B7, B8, B9**. Die IDs sind dieselben wie im Canvas.

Voraussetzung: [Paket 1](paket-1-sicher-aussteigen.md) ist gebaut und committet. Von [Paket 2](paket-2-sehen-ob-es-klappt.md) hängt dieses Paket nicht ab. Beide berühren aber `phone` und `phoneview` und werden nacheinander gebaut.

## Problem

Die Handy-Seite funktioniert, hat aber Ecken, an denen man hängen bleibt:

- **Abgeschnittene Namen:** „Bus 700 → Hauptbahnhof/ZOB“ läuft als Titel rechts aus dem Bild. „Hauptbahnhof/Rosenstraße“ wird mitten im Wort gekappt.
- **Ausstieg als gleiche Karten:** Die Wahl des Ausstiegs zeigt vier gleiche Zeilen mit Pin. Dass es eine Strecke mit Reihenfolge ist, sieht man nicht.
- **Orange für die falsche Sache:** „Add favorite“ ist bei jedem Besuch das lauteste Element, obwohl meist eine Fahrt startet. Seit Paket 1 bedeutet Orange „deine Haltestelle“.
- **Die Startseite ist für alle gleich:** Wer zum ersten Mal kommt, sieht die Anleitung ganz unten. Wer gerade angekommen ist, sieht eine Zählung „2 hints · 0 inputs · 6 min“, die niemand versteht.
- **Einstellungen und Kleingedrucktes auf der Startseite:** Schalter, Testknopf, Gesten, Quellen und Version stehen unter den Favoriten und machen die Seite lang.
- **Zu viel Text:** Viele Unterzeilen wiederholen den Titel darüber oder den Abschnittskopf.
- **Favorit startet nur auf der Brille:** Die Seite eines Favoriten zeigt die nächste Verbindung, hat aber keinen Knopf, um sie zu starten.

## Lösung

- **B4, nichts abgeschnitten:** Titel und Haltestellennamen brechen um. Kein Name endet mit „…“.
- **B5, Ausstieg als Linie:** Die Wahl des Ausstiegs ist dieselbe Linie wie später die Fahrt. Der angetippte Halt wird orange.
- **B6, Orange heißt deine Haltestelle:** „Add favorite“ ist nur ohne Favoriten die orange Leiste, danach die letzte Zeile der Liste. „Start ride“ bleibt orange.
- **B7, Startseite nach Lage:** Erstnutzer sehen die Anleitung oben. Nach einer Ankunft steht die letzte Fahrt oben, in einem Satz. Die Einstellungen ziehen auf eine eigene Seite. Unnötige Unterzeilen entfallen.
- **B8, Vertrauenstext:** Auf der Seite Settings sagt ein Satz, wann der Standort an Transitous geht und was auf dem Handy bleibt.
- **B9, Favorit am Handy starten:** Die Seite eines Favoriten bekommt „Start ride“.

## Nutzergeschichten

1. Als Fahrgast möchte ich lange Haltestellennamen ganz lesen, damit ich zwei ähnliche Haltestellen unterscheiden kann.
2. Als Fahrgast möchte ich im Titel der Ausstiegswahl Linie und Ziel getrennt sehen, damit ich prüfen kann, ob ich die richtige Abfahrt getippt habe.
3. Als Fahrgast möchte ich die Halte als Strecke in Fahrtrichtung sehen, damit ich meinen Ausstieg an seiner Stelle auf der Linie finde.
4. Als Fahrgast möchte ich meinen Einstieg als ersten Punkt der Linie sehen, damit ich weiß, von wo gezählt wird.
5. Als Fahrgast möchte ich bei jedem Halt Ankunftszeit und Zahl der Halte sehen, damit ich dieselben Angaben wie später auf der Brille habe.
6. Als Fahrgast möchte ich lesen, dass der Tipp die Fahrt sofort startet, damit ich nicht aus Versehen starte.
7. Als Fahrgast möchte ich den angetippten Halt orange sehen, damit die Farbe schon hier meine Haltestelle bedeutet.
8. Als Fahrgast mit Favoriten möchte ich, dass „Add favorite“ nicht mehr das lauteste Element ist, damit mein Blick zuerst auf die Fahrt fällt.
9. Als Fahrgast ohne Favoriten möchte ich „Add favorite“ deutlich sehen, damit ich weiß, wie ich einen anlege.
10. Als Fahrgast mit sechs Favoriten möchte ich lesen, dass die Liste voll ist, damit ich verstehe, warum ich keinen neuen anlegen kann.
11. Als Fahrgast beim ersten Besuch möchte ich zuerst sehen, wie die App funktioniert, damit ich weiß, was nach dem Start passiert.
12. Als Fahrgast, der gerade angekommen ist, möchte ich die letzte Fahrt oben in einem Satz lesen, damit ich sehe, dass sie richtig geendet hat.
13. Als Fahrgast möchte ich später die letzte Fahrt weiter unten finden, damit sie mir beim nächsten Start nicht im Weg steht.
14. Als Fahrgast möchte ich die Einstellungen auf einer eigenen Seite, damit die Startseite kurz bleibt.
15. Als Fahrgast möchte ich den Testknopf für den Ton dort finden, wo ich den Ton einschalte, damit ich beides zusammen erledige.
16. Als Fahrgast möchte ich die Gesten der Brille als kleine Tabelle nachschlagen können, damit ich sie nicht aus einem Fließtext heraussuchen muss.
17. Als Fahrgast möchte ich lesen, wann mein Standort an Transitous geht, damit ich entscheiden kann, ob ich die App nutze.
18. Als Fahrgast möchte ich Quellen, Haftung und Version an einer Stelle finden, damit die Startseite sie nicht tragen muss.
19. Als Fahrgast möchte ich unter einem Titel keine Zeile lesen, die den Titel wiederholt, damit ich die Seite schneller überfliege.
20. Als Fahrgast möchte ich eigene Symbole für „Departures nearby“ und „Start somewhere else“, damit ich die drei Wege unterscheide.
21. Als Fahrgast möchte ich einen Favoriten am Handy starten können, damit ich nicht den Umweg über „Where to?“ nehme.
22. Als Fahrgast möchte ich, dass ein am Handy gestarteter Favorit seinen Namen und seine frühe Vorwarnung behält, damit er sich wie ein Start auf der Brille verhält.
23. Als Fahrgast ohne Verbindung zum Favoriten möchte ich lesen, warum „Start ride“ grau ist, damit ich weiß, was fehlt.
24. Als Mitentwickler (Rupomi) möchte ich die neue Rolle von Orange vor dem Bau sehen, damit das gemeinsame Designsystem nicht ohne mich wechselt.

## Umsetzungsentscheidungen

### Gestaltungsregeln

Es gelten die Gestaltungsregeln aus Paket 1, Abschnitt „Gestaltungsregeln“. Dazu kommt die Regel aus dem Artboard „Texte: was gestrichen ist“: Ein Text bleibt nur, wenn ohne ihn etwas fehlt. Er wiederholt weder Titel noch Knopf noch die Zeile daneben.

### Module und Nähte

- **Handy-Daten (`phoneview`):** Die Naht für alles, was dieses Paket zeigt. Vorbereitet sind `exitChoices` (Ausstiegswahl), `homeVisit` (Lage der Startseite) und `settingsSummary`. Neu kommen dazu: die Reihenfolge der Abschnitte der Startseite, die Zeile der letzten Fahrt und der Zustand der Leiste „Start ride“ eines Favoriten.
- **Handy-Seite (`phone`) und Spurt:** Sie machen aus den Daten Markup. Eine neue Seite `settings` kommt dazu. Die vorhandenen Funktionen für Einstellungen und Kleingedrucktes ziehen dorthin um.
- **Orchestrierung (`app`):** Sie ändert sich nicht. B9 ruft den Start einer Fahrt so auf, wie die Brille es für einen Favoriten tut.

### B4: Nichts mehr abgeschnitten

- Titel in Anton brechen um, auch mitten in langen Wörtern. Nach „/“ darf immer umbrochen werden.
- Der Titel der Ausstiegswahl trägt die Linie als dunkle Marke über dem Ziel, das Ziel steht in Anton 40 px statt 56 px. Der Pfeil entfällt, weil die Marke über dem Ziel dasselbe sagt.
- Haltestellennamen in Zeilen brechen auf zwei Zeilen um. Die Zeile wird dafür höher.
- Unterzeilen sind nach den Kürzungen dieses Pakets so kurz, dass sie bei 375 px Breite in eine Zeile passen. Wo eine doch zu lang wird, bricht sie um.

### B5: Ausstieg als Linie wählen

- Zurück-Link „Departures“, darunter der Titel aus B4. Ein Untertitel fehlt.
- Der Abschnitt heißt „Get off at“, rechts daneben steht „Tap to start the ride“. Der Hinweis bleibt, weil der Tipp die Fahrt ohne Rückfrage startet.
- Die Halte stehen als Linie, mit derselben Zeitstrahl-Komponente wie die Fahrt:
  - Erste Zeile ist der Einstieg mit Ring, Abfahrtszeit und „You board here, Bay 1“. Ohne Steig steht nur „You board here“. Die Zeile ist nicht tippbar.
  - Jeder weitere Halt zeigt links die Ankunft in Anton, den Namen und darunter die Zahl der Halte, „1 stop“ oder „2 stops“.
  - Jede tippbare Zeile ist mindestens 56 px hoch.
- Der angetippte Halt wird über die ganze Zeile signalorange mit dunkler Schrift. Das ist die vorhandene Spurt-Zeile für „aktuell“. Sie bleibt so stehen, bis die Fahrtansicht erscheint.
- Der Tipp startet die Fahrt wie heute. Ein Fehltipp lässt sich mit „End ride“ und „Undo“ zurücknehmen.

### B6: Orange heißt deine Haltestelle

Vor dem Bau stimmt Rupomi zu oder ändert. Spurt ist gemeinsam.

- **Ohne Favoriten** bleibt „Add favorite“ die orange Leiste am unteren Rand.
- **Mit Favoriten** ist „Add favorite“ die letzte Zeile der Favoritenliste, mit grauem Rahmen und Plus-Symbol. Die Leiste entfällt.
- **Mit sechs Favoriten** entfällt die Zeile. Der Kopf der Liste zeigt „6 of 6“, darunter steht der heutige Satz „6 favorites at most. Delete one to make room.“
- **„Start ride“** bleibt die orange Leiste, auf der Verbindungsseite und auf der Seite eines Favoriten. Der Tipp löst die Fahrt zur eigenen Haltestelle aus.
- **„Save favorite“** wird anthrazit.
- Keine der Leisten trägt einen Pfeil.

### B7: Startseite nach Lage, Seite Settings, kürzere Texte

**Drei Lagen.** `homeVisit` entscheidet aus Favoriten, letzter Fahrt und Uhrzeit:

| Lage | Bedingung | Reihenfolge der Abschnitte |
|---|---|---|
| erster Besuch | kein Favorit, keine letzte Fahrt | How to ride, Quick ride, Favorites, Settings |
| gerade angekommen | letzte Fahrt jünger als 10 min | Last ride, Quick ride, Favorites, Settings, How to ride |
| sonst | | Quick ride, Favorites, Last ride, Settings, How to ride |

- Der Kopf zeigt beim ersten Besuch das Logo und „Tells you one stop ahead.“ In den anderen Lagen steht nur das Logo.
- **Quick ride:** Rechts im Kopf steht das Standort-Symbol vor „Near Am Küchengarten“. „Departures nearby“ bekommt ein Bus-Symbol, „Start somewhere else“ eine Fahne.
- **Favorites:** Jede Zeile zeigt den Namen und darunter nur das Ziel. Ohne Favoriten steht „No favorites yet.“
- **Last ride:** Eine Zeile, „Arrived at Steintor, 07:52“, darunter Linie und Dauer, „Bus 700, 6 min“. Bei mehreren Linien stehen alle, durch Kommas getrennt. Die Zählung der Hinweise und Eingaben und die Liste der Hinweise entfallen auf der Startseite.
- **Settings:** Eine Zeile „Settings“ ohne Unterzeile. Sie führt auf die neue Seite.

**Seite Settings.**
- Zurück-Link „My Stop“, Titel „Settings“.
- Die Schalter „Wheelchair“ und „Tone“, der Knopf „Test tone in 10 s“ und sein Hinweis stehen wie heute. Aus „Three beeps = it works.“ wird „Three beeps mean it works.“
- „On the glasses“ als Tabelle mit zwei Spalten:

  | Geste | Wirkung |
  |---|---|
  | Press | picks the line shown |
  | Swipe | turns the page |
  | Long press | ends a ride |
  | Double press | closes the app |

- „About“ mit der Version rechts im Kopf, darunter der Text aus B8, die Quellen und die Haftung:
  - „Timetables and live times come from Transitous and its sources. Stop data © OpenStreetMap contributors.“ Der Link auf die Quellen von Transitous bleibt.
  - „Hints come without guarantee. Announcements on site take priority.“
- Während einer Fahrt zeigt das Handy nur die Fahrtansicht. Settings ist dann nicht erreichbar. Den Ton schaltet dort der Hinweis C2.

**Gekürzte Texte.** Das Artboard „Texte: was gestrichen ist“ führt jede Stelle mit vorher, jetzt und Grund. Zu diesem Paket gehören:

| Seite | Stelle | Jetzt |
|---|---|---|
| Start | Unterzeile von „Where to?“ | entfällt |
| Start, Abfahrten | Unterzeile von „Start somewhere else“ | entfällt |
| Start | Kopf „Favorites“ | ohne Zusatz, erst bei sechs „6 of 6“ |
| Start | Favorit-Zeilen | nur das Ziel |
| Start | Zeile „Settings“ | ohne Unterzeile |
| Settings | Schalter „Tone“ | „Beeps with “Get off”.“ |
| Ausstieg | gewählter Halt | „2 stops“ |
| Favorit | Fußweg der Verbindung | ohne „From where you are“ |
| Favorit | Zeile für den festen Start | „Fixed start, if location is off“ |

Ist ein anderer Start gewählt, bleiben die Unterzeilen, die ihn nennen. Sie wiederholen dann nichts.

### B8: Vertrauenstext

- Auf der Seite Settings steht unter „About“ der Satz: „Your location goes to Transitous only when you open the app, search, look up departures or start a ride, rounded to about 10 m. Near your stop it is compared on this phone and not sent.“
- Der Satz folgt dem Abschnitt Privacy der README. Ändert sich dort etwas, ändert sich der Satz mit.
- Symbolzeilen mit Versprechen wie „never sent“ gibt es nicht. Die README sagt etwas anderes.

### B9: Favorit am Handy starten

- Die Seite eines Favoriten bekommt am unteren Rand die orange Leiste „Start ride“.
- Der Tipp startet die gezeigte Verbindung und führt in die Fahrtansicht. Die Fahrt trägt den Namen des Favoriten und seine Einstellung „Early warning“, wie beim Start auf der Brille.
- Ohne startbare Verbindung ist die Leiste grau und nennt den Grund, mit den Texten der Verbindungsseite:

  | Zustand der Verbindung | Hinweis |
  |---|---|
  | lädt | „Finding the next connection…“ |
  | kein Netz | „No connection to the timetable service“ |
  | Standort aus, kein Start | „Turn on location or pick a start stop“ |
  | zu Fuß erreichbar | „You can walk there“ |
  | nichts gefunden | „No connection found“ |

- Alles andere auf der Seite bleibt, bis auf die zwei gekürzten Zeilen aus B7.

## Testentscheidungen

**Was ein guter Test hier ist**
- Er prüft, welche Daten eine Ansicht bei gegebenem Zustand zeigt: Reihenfolge der Abschnitte, Wortlaut der Zeilen, Zustand einer Leiste.
- Er prüft kein HTML und kein CSS.

**Was getestet wird**
- **`phoneview`:**
  - die drei Lagen der Startseite mit ihren Abschnitten, dazu die Grenze von 10 min
  - der Kopf mit und ohne „Tells you one stop ahead.“
  - die Zeile der letzten Fahrt für eine und für mehrere Linien
  - Favoriten: leer, mit Einträgen, mit sechs Einträgen
  - die Ausstiegswahl: Einstieg mit und ohne Steig, Zahl der Halte, Ankunftszeiten
  - der Zustand der Leiste „Start ride“ für alle Zeilen der Tabelle aus B9
  - keine neue Zeile enthält „·“

**Vorbilder im Code**
- Die Tests in `phoneview` für `homeVisit`, `exitChoices` und `settingsSummary`.

**Was nicht unter vitest läuft**
- Umbruch, Farben und Höhen. Sie werden mit `npm run shots` vor und nach der Änderung verglichen, bei 375 px Breite.
- Neue Zustände für den Screenshot-Lauf: erster Besuch (`&fresh=1`), gerade angekommen, Ausstiegswahl mit langem Namen, Seite Settings, Seite eines Favoriten mit und ohne Verbindung. Wo ein Zustand heute einen Tipp braucht, kommt ein Demo-Schalter dazu.

**Brille.** Dieses Paket ändert auf der Brille nichts. Ein Simulatorlauf im Brillentempo ist deshalb nicht nötig, ein Lauf durch den Start eines Favoriten am Handy schon: Er zeigt, dass die Brille danach die Fahrt führt.

**Was nur die Hardware zeigt**
- Nichts Neues. Der Testknopf für den Ton verhält sich wie heute.

## Nicht im Umfang

- **Der Beleg auf der Brille in einer Zeile** („Arrived at Steintor, 07:52“, im Canvas A5) und **die Fahrtansicht nach der Ankunft**, die heute „Hints“, „Inputs“ und „Ride“ als Kennzahlen zeigt. Beides gehört zusammen und braucht Rupomis Entscheidung, weil der Beleg ein Konzept der App ist. Die Startseite dieses Pakets zeigt die letzte Fahrt schon ohne Zählung.
- **Die Seiten „Where to?“, Verbindung, „New favorite“ und die Suchen.** Sie bleiben wie heute, bis auf die Farbe und den Pfeil der Leisten aus B6.
- **Die Abfahrten.** Sie gehören zu Paket 2 (B1). Nur die Unterzeile von „Start somewhere else“ entfällt hier wie dort.
- **Die übrigen „·“ der App** in Texten, die dieses Paket nicht anfasst.
- **Der Kanaltest** aus dem Entwurf [kanaltest.md](kanaltest.md). Er baut den Knopf „Test tone in 10 s“ aus und kommt danach.
- **Fahrzeit auf Favoriten** aus [favoriten-fahrzeit.md](favoriten-fahrzeit.md).
- Push, Even-Hub-Portal und eine Versionserhöhung.

## Weitere Hinweise

### Arbeitsschritte und Koordination

Simulator und `npm run check` laufen nie parallel. Jeder Schritt wird test-first gebaut. Alle Schritte berühren `phone` und laufen deshalb nacheinander.

| Schritt | Inhalt | Berührt | Fertig, wenn |
|---|---|---|---|
| **S1 (B7 Settings, B8)** | Seite Settings, Zeile auf der Startseite, Vertrauenstext | `phone`, Spurt | Screenshots der Seite Settings und der Startseite ohne Schalter |
| **S2 (B7 Startseite)** | drei Lagen, letzte Fahrt, Symbole, gekürzte Texte | `phoneview` mit Tests, `phone` | Tests grün; Screenshots für erster Besuch, gerade angekommen und sonst |
| **S3 (B4, B5)** | Titel, Umbruch, Ausstieg als Linie | `phoneview` mit Tests, `phone`, Spurt | Tests grün; Screenshot der Ausstiegswahl mit langem Namen bei 375 px |
| **S4 (B9)** | „Start ride“ beim Favoriten | `phoneview` mit Tests, `phone` | Tests grün; im Simulator startet der Favorit am Handy, die Brille führt die Fahrt |
| **S5 (B6)** | Rolle von Orange, Leisten ohne Pfeil | `phone`, Spurt | Rupomi hat zugestimmt; Screenshots mit keinem, zwei und sechs Favoriten |

- S5 steht am Ende, damit die übrigen Schritte nicht auf Rupomi warten. Bis dahin bleibt „Add favorite“ wie heute.
- Commits entstehen im Submodul je Schritt, sobald der Nutzer sie freigibt. Push nur nach Rückfrage.

### Stand nach dem Bau

- `npm run check -w my-stop` ist grün, 121 Tests.
- **In Screenshots gesehen** (`shots/paket3/`, Simulator, 480 px breit): Startseite mit und ohne Favoriten, Seite Settings, Ausstiegswahl als Linie, Seite eines Favoriten mit „Start ride“.
- **Nicht gesehen:** die Startseite direkt nach einer Ankunft, sechs Favoriten, der orange Halt beim Tippen, „Start ride“ ohne Verbindung, die Breite 375 px. Diese Fälle decken die Tests der Daten, nicht das Aussehen.
- **Nicht ausprobiert:** der Start eines Favoriten am Handy bis zur Fahrt auf der Brille. Der Simulator kann die Handy-Seite nicht tippen.
- **Abweichungen von der Spec:**
  - Der Vertrauenstext nennt auch das Öffnen der App, weil die README das so sagt.
  - Der Beleg merkt sich zusätzlich den Ausstieg und die Linien, damit die Zeile „Arrived at Steintor, 07:52“ und „Bus 700, 6 min“ stimmt. Die README nennt das jetzt mit.
  - B6 ist gebaut, obwohl Rupomis Zustimmung fehlt. Sie ist vor dem Push nötig.
- **Brille:** Dort ändert sich nichts.

### Offen

- **B6:** Rupomis Zustimmung zur Rolle von Orange und zur anthrazitfarbenen Leiste „Save favorite“.
- **Letzte Fahrt mit Umstieg:** Ob bei drei Linien alle in der Unterzeile stehen oder nur die Dauer. Die Spec nennt alle. Passt das bei 375 px nicht, bleibt nur die Dauer.
