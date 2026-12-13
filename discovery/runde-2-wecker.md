# Discovery Runde 2: Was beim Aussteige-Wecker zählt

Stand 13.12.2026. Ergänzt [ux-recherche.md](ux-recherche.md). Visuell aufbereitet im Design-Canvas „My Stop · UX-Änderungen“ (Seite Discovery).

Zwei Stränge:

1. **Fehleranalyse im Code:** Gelesen wurden `ride.ts`, `app.ts`, `alert.ts`, `location.ts`, `glasses.ts` und `phone.ts`. Geändert wurde nichts. Drei Kernaussagen sind gegengeprüft:
   - `hold` greift nur ohne Live-Daten (`ride.ts`, `notePosition`).
   - Der Ton ist standardmäßig aus (`ALERT_OFF`).
   - Das Ergebnis von `phoneAlert` wird verworfen (`app.ts`, `alertOnPhone`).
2. **Webrecherche:** Wer braucht den Hinweis, wann und wie, und welche Regeln gelten in Deutschland.

## Fünf Fragen an einen Aussteige-Wecker

| Frage | Heute | Kern aus dem Code | Kern von Fahrgästen | Antwort |
|---|---|---|---|---|
| Kommt der Alarm an? | Lücke | Die Brille kann nur anzeigen. Der Ton ist aus, ein blockierter Ton wird verworfen. Eine getrennte Brille bleibt unbemerkt, und der Beleg zählt den Hinweis trotzdem. Bei gesperrtem Handy kann das Bild einfrieren. | Etwa jeder Dritte hat schon eine Haltestelle verschlafen. Das Zwei-Sinne-Prinzip verlangt zwei Sinne. | C2, A1, B3 |
| Am richtigen Halt? | Lücke | „Get off now“ kommt 45 s vorher, auch wenn der Bus noch am Halt davor steht. Die 300-m-Nähe kann dort schon auslösen. Beim anderen Bus derselben Linie widerspricht die Position den Live-Zeiten nie. | Ein Alarm knapp daneben ist so schädlich wie ein verpasster (TAD-Studie). | C1, C6, C3 |
| Früh genug zum Handeln? | teils | Die Vorwarnung sagt nicht, was zu tun ist. | Haltewunsch spätestens einen Halt vorher. Ältere sollen sitzen bleiben, bis der Bus hält. Rollstuhl, Kinderwagen und volle Fahrzeuge brauchen mehr Zeit. | A3, C5 |
| Bin ich richtig unterwegs? | teils | Keine Position in der Fahrtansicht, keine Uhrzeit auf der Brille. | „Bin ich richtig?“ ist die Hauptfrage von Ortsfremden. Eine Linie mit „Du bist hier“ hilft. | B2, A1, B1 |
| Was, wenn es schiefgeht? | teils | Ausfall, gemeldeter Anschlussverlust, Gleiswechsel und Skip sind gut gelöst. Ein tatsächliches Vorbeifahren oder ein verpasster Umstieg endet still. | Störungen kommen im Fahrzeug oft nur per Lautsprecher, was Schwerhörige trifft. | C4, C3 |

## Neue IDs

- **C1** „Get off now“ nie, solange das Fahrzeug noch am vorletzten Halt steht. Dazu Nähe nur, wenn der Fahrgast näher am Ausstieg ist als dieser Halt. Pure Logik in `ride.ts`, testbar. **Paket 1.**
- **C2** Stiller Alarm wird sichtbar. Beim Fahrtstart sagt das Handy, ob es mitklingelt („Phone stays silent“). Ein `blocked` von `phoneAlert` wird gemeldet („Tone blocked · tap once“). **Paket 1.**
- **C3** Die Position widerspricht dem Plan: anderer Bus, vor Plan vorbeigefahren, falsche Richtung. Positionsprüfung auch bei Live-Daten, dazu „Steintor passed?“ / „Other bus?“. **Später.**
- **C4** Knopf „Missed it“ auf dem Handy löst `replan` aus. **Später.**
- **C5** Einstellung „Extra time to the door“: ein Halt früher, mindestens doppelte Zeit, im Bus „Tell driver“. **Später.**
- **C6** Nur Fahrplan ohne Bestätigung durch die Position: „~ Soon: Steintor“ statt „Get off now“. **Paket 2.**

## Paketschnitt neu

- **Paket 1, sicher aussteigen:** A1, A3, C1, C2, B2
- **Paket 2, sehen, ob es klappt:** B1, B3, A2, A4, C6
- **Paket 3, Handy aufräumen:** B4, B5, B6, B7, B8, B9 („Start ride“ auf der Seite eines Favoriten, heute startet er nur auf der Brille)
- **Später:** C3, C4, C5, Störungen als Text auf der Brille, „I'm on board“, dazu der Ausblick aus Runde 1

## Top 10 Fehlerfälle (Code)

1. Anderer Bus derselben Linie: der Alarm kommt zu früh oder zu spät. Häufig, Folge: verpasst.
2. Handy gesperrt, WebView schläft: Die Brille friert ein. Wie oft das passiert, ist unbekannt. Folge: verpasst.
3. Fahrgast döst: Der Ton ist aus oder blockiert, und es bleibt still. Häufig, Folge: verpasst.
4. „Now“ schon am vorletzten Halt. Häufig in der Innenstadt, Folge: zu früh ausgestiegen.
5. Bus vor Plan, nur Fahrplan: `hold` hält bis zu 30 min zurück, dann endet die Fahrt still. Gelegentlich, Folge: verpasst.
6. Brille getrennt oder nicht getragen: kein Hinweis, der Beleg zählt trotzdem mit. Gelegentlich, Folge: verpasst.
7. Umstieg tatsächlich verpasst, laut Daten aber machbar. Gelegentlich, Folge: verwirrt.
8. Schon eingestiegen, dann Quick ride: Der eigene Bus fehlt in der Liste. Gelegentlich, Folge: lästig.
9. Die Nähe-Schätzung läuft vor der Ankunft ab. Selten, Folge: verwirrt.
10. Falsche Richtung. Selten, Folge: verwirrt.

Nachstellen im Demo-Modus:
- `drift=1`, `miss=1`, `cancel=1` und `skip=1` gibt es. `skip=1` fehlt in der README.
- Vorgeschlagene neue Demo-Flags: `&early=1` (Bus vor Plan) und `&otherbus=1` (Position folgt dem nächsten Takt).

## Korrekturen an Runde 1

- **Vibration als Standard** (Vorschlag Strang 2) **geht nicht.** Laut `alert.ts` vibriert die WebView der Even-App nicht. Der zweite Sinn bleibt der Ton.
- **Nicht nur „zu spät“ schadet:** Ein Alarm knapp daneben schadet genauso.
- **„Get off now“ 45 s vorher passt für Bahnen.** Im Bus erst, wenn der Halt davor vorbei ist (C1).
- **Der Beleg** zählt berechnete Hinweise, nicht gezeigte. Quittieren zählt als „input“, „0 inputs“ heißt also auch „nie quittiert“.

## Vorlauf, Vorschlag

- **Bus und Tram:** Vorwarnung mit „Press stop“ bei Abfahrt vom vorletzten Halt, mindestens 60 s vorher. Beleg: Vestische „Halten auf Wunsch“, Haltewunsch spätestens einen Halt vorher.
- **U-, S- und Stadtbahn:** einen Halt vorher, mindestens 90 s. „Now“ bei 45 s ist hier richtig. Die Zahlen sind geschätzt.
- **Regionalzug:** etwa 3 min vorher. Geschätzt.

## Offen, nur auf echter Brille oder mit gesperrtem Handy

- Laufen `setInterval`, `fetch` und `getAppLocation` bei gesperrtem Handy weiter? Das lässt sich nur mit einem Beta-Build prüfen.
- Spielt der Web-Audio-Ton bei gesperrtem Handy, auch nach einem Start nur über die Brille?
- Was zeigt die Brille, wenn die Verbindung abreißt? Was liefert dann `textContainerUpgrade`?
- Meldet `onDeviceStatusChanged` „nicht getragen“ verlässlich und schnell?
- Fällt ein ruhiger 3-px-Rahmen auf?
- Stehen das My-Stop-Band und die Untertitel der G2 („Conversate“) gleichzeitig im Bild?
- Liefert `getAppLocation` einen Zeitstempel?

## Quellen (Strang 2, Auswahl)

- TAD/USF 2010: https://rosap.ntl.bts.gov/view/dot/18236
- WayFinder: https://usa.streetsblog.org/2020/06/25/new-app-makes-mass-transit-accessible-to-people-with-cognitive-disabilities
- OrienTrip/Curtin: https://www.curtin.edu.au/news/deafening-sounds-and-blinding-lights-navigating-public-transport-on-the-autism-spectrum/
- Autism CRC 2020: https://www.autismcrc.com.au/sites/default/files/reports/3-041_Young-autistic-adults-on-public-transport_Report_2020.pdf
- Vestische „Halten auf Wunsch“: https://www.vestische.de/halten-auf-wunsch?pdf=1264
- VRR, Tipps für Fahrgäste mit Gehhilfe oder Rollstuhl: https://www.bus-und-bahn.de/fileadmin/user_upload/dokumente_2026/broschueren/broschuere_tipps_fuer_fahrgaeste_mit_gehhilfe_oder_rollstuhl.pdf
- ZVV, blaue Taste: https://www.zvv.ch/de/service/hindernisfrei-reisen/reisen-mit-gehbehinderung/bus.html
- Das Sichere Haus, Rollator in Bus und Bahn: https://das-sichere-haus.de/fileadmin/user_data/Sicher-leben/Senioren/Kompaktinfos/dsh-kompaktinfo-rollator-bus-bahn_2016.pdf
- Haltezeiten mit belasteten Fahrgästen: https://pmc.ncbi.nlm.nih.gov/articles/PMC7985966
- Dunning 2011 (Echtzeitinfo): https://kuscholarworks.ku.edu/bitstream/handle/1808/19363/Dunning_2011_UniversityTraveler.pdf
- Kopenhagen, Ansagen für Blinde: https://digital.wpi.edu/downloads/d217qp991
- HearingTracker-Forum (G2 und Hörverlust): https://forum.hearingtracker.com/t/-/111040
- Vodafone-Umfrage via YEP: https://www.yorkshireeveningpost.co.uk/news/checking-our-phone-at-night-makes-us-too-tired-to-get-off-at-the-right-stop-1280412

Grenzen:
- DIN 18040-3 war nicht direkt lesbar.
- Die PDF der WayFinder-Evaluation (USDOT 2021) ließ sich nicht auslesen.
- Feste Vorlaufzeiten nennt keine Norm.
