# Discovery Runde 3: Wie der Hinweis den Fahrgast erreicht

Stand 13.12.2026. Ergänzt [runde-2-wecker.md](runde-2-wecker.md), dort Frage 1 „Kommt der Alarm an?“. Geändert wurde am Code nichts.

Die Frage: Welche Kanäle hat My Stop, um den Fahrgast auf „Get off next“ und „Get off now“ aufmerksam zu machen, was davon lässt sich verbessern und was geht nicht.

Gelesen:

- Workspace-Doku: `docs/even-hub/platform.md`, `widgets.md`, `dev-loop.md`, `design/patterns.md`, `community-resources.md`
- SDK-Typen 0.0.16 (`index.d.ts`): vollständige Methodenliste, `DeviceStatus`, Textfelder
- My Stop: `alert.ts`, `band.ts`, `glasses.ts`, `app.ts`, `app.json`, README
- Feldnotizen `matic-even` (Sensoren, Lifecycle, WebView), die im Workspace bisher als ungelesen geführt waren

Herkunft jeder Aussage:

- **[sdk]** aus den Typen
- **[docs]** offizielle Even-Doku, wie sie im Workspace zusammengefasst ist
- **[hier]** in diesem Workspace gesehen oder im Code von My Stop belegt
- **[community]** Einzelbeobachtung Dritter, als Annahme zu behandeln
- **[web]** allgemeines Wissen über WebViews und Web Audio, in der Even-App nicht geprüft

## Ergebnis in Kürze

1. Die Brille hat genau einen Kanal, das Bild. Kein Lautsprecher, keine Haptik, und die SDK hat keinen Aufruf dafür. [docs] [sdk]
2. Der zweite Sinn kann nur vom Handy kommen, und dort bleibt der Ton. Vibration und Systembenachrichtigungen sind aus der WebView nicht erreichbar.
3. Der Ton ist heute schwächer, als er sein müsste: aus als Standard, kurz, tief, leise, und bei einem Fahrtstart über die Brille oft blockiert. Hier liegen die billigsten Verbesserungen.
4. Evens eigene Benachrichtigungen brauchen einen Server und kommen im Minutentakt. Für den Alarm taugen sie nicht.
5. Fast alles, was bei gesperrtem Handy passiert, ist ungeprüft. Ein Kanaltest auf der Handy-Seite klärt das in einer Fahrt.

## Die Kanäle

| Kanal | Geht es? | Beleg |
|---|---|---|
| Bild auf der Brille | Ja, solange My Stop auf der Brille offen ist und die Brille getragen wird | [hier] |
| Ton auf der Brille | Nein, die G2 hat keinen Lautsprecher | [docs] |
| Vibration der Brille oder des Rings | Nein, kein SDK-Aufruf | [docs] [sdk] |
| Ton vom Handy (Web Audio) | Ja nach einem Tipp auf die Handy-Seite. Bei gesperrtem Handy offen | [hier] |
| Sprache vom Handy | Offen. `speechSynthesis` gibt es in iOS-WebViews, in Android-WebViews meist nicht | [web] |
| Vibration des Handys | Nein. Die WebView der Even-App hat auf dem Testgerät nicht vibriert. iOS kennt `navigator.vibrate` gar nicht | [hier] [web] |
| Systembenachrichtigung des Handys | Nein. WebViews haben keine Notification-API, die SDK hat keinen Aufruf | [web] [sdk] |
| Sperrbildschirm, Live Activity, Uhr | Nein, alles native Funktionen der Even-App | [sdk] |
| Even-Benachrichtigung über `notify` | Technisch ja, für den Alarm nein (siehe unten) | [docs] |
| Dashboard-Widget | Zeigt nur an, braucht einen Server | [docs] |

Die Methodenliste der SDK ist kurz: Nutzer, Gerät, Speicher, Standort, Fotos, Seiten, Text, Bild, Mikrofon, IMU. Nichts davon gibt etwas aus außer Text und Bild. [sdk]

## Brille: mehr aus dem Bild holen

Heute: „Get off now“ steht hell im Band unten links, der Rahmen wechselt einmal pro Sekunde zwischen 1 px und 3 px. Jeder Wechsel ist ein Seitenneubau.

Was Aufmerksamkeit fängt, ist das plötzliche Erscheinen und der Sprung in der Helligkeit, weniger die Dauerbewegung (Runde 1, Yantis und Jonides). Daraus folgen diese Kniffe:

- **Erst leer, dann Alarm.** Das Band einen Takt lang ausblenden und dann den Alarm zeigen. Ein Erscheinen aus dem Nichts fällt stärker auf als ein Textwechsel an derselben Stelle. Kosten: zwei Sends.
- **Fläche statt Rahmenbreite.** Beim Alarm ein Rahmen um das ganze Bild (576×288) statt um das Band. Der Reiz wandert aus der Ecke in das ganze Sichtfeld. Ein 3-px-Rahmen bleibt weit unter der Grenze von 25 % leuchtender Fläche. Ein Neubau, etwa 165 ms. [community]
- **Blinken über Text, nicht über den Rahmen.** Ein Balken aus Blockzeichen (`━━━━━━`), der per `textContainerUpgrade` an- und ausgeht, kostet 60 bis 270 ms und keinen Neubau. Der Rahmenpuls kostet jedes Mal einen Neubau. [hier]
- **Helligkeit nie allein.** `textColor` 0 bis 4 lässt sich per Upgrade ändern, aber auf Glas sehen die Stufen einander ähnlich. Immer mit einem Zeichen oder Rahmen koppeln. [community]
- **Stoßweise statt dauernd.** Drei Pulse, dann stehen lassen, alle 8 s wieder, im Takt des Handy-Tons. Dauerblinken stumpft ab und kostet Akku der Brille.
- **Großer Text geht nicht.** Die Firmware hat eine Schriftgröße. Ein großes Wort wäre ein Bild, einmal gesendet 250 bis 700 ms. Als Standbild möglich, als Blinken nicht. [hier]

Grenzen der Brille:

- Geschlossene Augen sieht kein Bild. Wer döst, braucht das Handy.
- Das Bild kommt nur, wenn My Stop auf der Brille offen ist. Wer zum Dashboard wechselt, bekommt nichts.
- Bei gesperrtem Handy kann das Band einfrieren, wenn die WebView schläft (Runde 2, Fehlerfall 2).

Offen und in einer Minute auf der Brille zu klären: Fällt ein Vollbildrahmen stärker auf als das Band, und nimmt man einen hellen Wechsel durch geschlossene Lider wahr.

## Brille als Sensor: schaut der Fahrgast hin?

Die Brille kann nichts ausgeben, aber sie kann melden, ob der Hinweis eine Chance hat.

- **`isWearing`** kommt über `onDeviceStatusChanged` und wechselt, während eine App offen ist. [sdk] [community] My Stop nutzt es noch nicht. Falle: Die Trageerkennung ist eine Einstellung des Nutzers. Ist sie aus, meldet das Feld von Anfang an `false` und ändert sich nie. Regel daraus: „nicht getragen“ nur glauben, wenn in dieser Sitzung schon einmal `true` kam.
- **`connectType`** meldet eine getrennte Brille. Das ist B3.
- **IMU** über `imuControl`. Eine Feldnotiz trennt bei 1 Hz „Kopf unten und still“ (Blick aufs Handy oder Dösen, Neigung −23° bis −43°) von „Kopf oben“. [community] Für My Stop heißt beides dasselbe: Das Band wird gerade nicht gesehen. Dann kann der Ton früher und öfter kommen. Ein Nicken könnte „got it“ ersetzen.

Kosten der IMU: läuft im Simulator nicht, muss bei jedem Exit abgeschaltet werden (sonst Ablehnung im Review), eine Lücke von 29 s wurde beobachtet, Akkuverbrauch unbekannt. Das ist ein Baustein für später, nach einem Probelauf.

## Handy: den Ton stärker machen

Der Ton ist der einzige zweite Sinn. Stand heute: aus als Standard, 660 Hz für 0,18 s als Vorwarnung, dreimal 880 Hz als Alarm, Lautstärke 0,25, Wiederholung alle 8 s. [hier]

Kniffe, nach Nutzen geordnet:

1. **Bestätigungston beim Fahrtstart.** Der Tipp auf „Start ride“ oder auf die Haltestelle ist die Geste, die Web Audio freischaltet. Ein kurzer Ton in diesem Moment beweist dem Fahrgast, dass der Kanal offen ist, und er hört die Lautstärke, bevor er das Handy einsteckt. Das ersetzt den „Test tone in 10 s“ im Alltag.
2. **Länger und höher.** Bluetooth-Kopfhörer schlafen ein und verschlucken die ersten 100 bis 300 ms. Die Vorwarnung von 0,18 s kann ganz verloren gehen. [web] Besser ein Muster von mindestens einer Sekunde mit einem leisen Vorlauf. Handy-Lautsprecher und Gehör sind bei 2 bis 4 kHz am stärksten, Motorlärm liegt tiefer. Zwei Töne im Wechsel um 1,5 bis 3 kHz und volle Lautstärke statt 0,25.
3. **Den Zustand des Audio-Kontexts beobachten.** iOS unterbricht ihn nach Anruf oder Siri. Bei jedem Poll `state` prüfen und die C2-Meldung zeigen, sobald er nicht mehr läuft. Heute fällt das erst beim Alarm auf.
4. **Alarm auf der Audio-Uhr vorplanen.** Web Audio startet Töne zeitgenau im Audio-Thread, unabhängig von JS-Timern. [web] Bei jedem Poll den Alarmton für die erwartete Zeit einplanen und den alten verwerfen. Bleibt JS bei gesperrtem Handy stehen, kommt der Ton trotzdem, mit dem letzten bekannten Stand. Ob der Audio-Thread in der Even-App dann weiterläuft, muss das Gerät zeigen. Der Ton wäre in dem Fall nur so genau wie der Fahrplan und sollte sich anders anhören als der bestätigte Alarm.
5. **Stummschalter am iPhone.** In Safari folgt Web Audio dem Stummschalter, ein `<audio>`-Element nicht. [web] Ob das in der Even-App gilt, ist offen. Falls ja, den Alarm über ein `<audio>`-Element mit erzeugter WAV-Datei spielen.
6. **Sprache im Kopfhörer.** „Get off now. Steintor.“ ist im Kopfhörer eindeutiger als ein Piepton, der von jeder App stammen kann. Geht nur, wo `speechSynthesis` existiert. Probe nötig.
7. **Ton als Standard anbieten, nicht verstecken.** Beim ersten Fahrtstart einmal fragen, statt den Schalter in den Settings zu lassen. Das trägt C2 weiter.

Was die App nicht kann: die Medienlautstärke lesen oder setzen, erkennen, ob Kopfhörer verbunden sind, den „Nicht stören“-Modus umgehen. Der Bestätigungston aus Punkt 1 ist die einzige Kontrolle.

## Was nicht geht

- **Vibration.** In der WebView der Even-App getestet und ohne Wirkung. Auf iOS ist `navigator.vibrate` nie vorhanden. Keine weitere Zeit hineinstecken, bis Even einen Aufruf in die SDK nimmt.
- **Push oder lokale Benachrichtigung.** Kein Weg aus der WebView. Links öffnen nur Evens eigenen In-App-Browser, `mailto:` und `sms:` tun nichts. [community] Damit entfallen auch Umwege über Kalender, Wecker-App oder Kurzbefehle.
- **Ton aus der Brille.** Keine Hardware.
- **Weckton trotz Stummschaltung oder „Nicht stören“.** Das können nur native Apps mit eigener Berechtigung.
- **Umwege über BLE-Protokolle, gepatchte Even-App oder lokale Brücken.** Im Workspace bewusst ausgeschlossen.

## Evens Benachrichtigungen (`notify`): warum nicht für den Alarm

So funktioniert es laut Doku: Die Even-App fragt alle 60 s oder seltener einen Server ab. Der Server führt eine Warteschlange je Empfänger und gibt höchstens eine Benachrichtigung zurück (Titel bis 100, Text bis 1000 Zeichen). Die Brille zeigt sie als Systemmeldung. Aus als Standard, der Nutzer schaltet sie je App ein. Läuft nur bei installierten Builds und nur, solange die Even-App läuft. [docs]

Der eine Vorteil: Die Meldung käme auch an, wenn My Stop auf der Brille nicht offen ist.

Dagegen spricht:

- **Takt.** Bis zu 60 s Verzug bei einem Alarm, der 45 s vor der Ankunft kommt.
- **Server.** My Stop hat heute genau eine Gegenstelle, Transitous. Ein eigener Server müsste jede Fahrt kennen. Das bricht die Datenschutzaussage und die Whitelist.
- **Kein zweiter Sinn.** Auch diese Meldung ist nur Bild.

Denkbar wäre es später für langsame Hinweise wie „Bus 700 fällt aus“ vor dem Losgehen. Das wäre eine eigene Entscheidung mit Server.

## Gesperrtes Handy: was man weiß

- Die Doku sagt: Bei gesperrtem Handy können JS, Timer und Netz stehen bleiben. [docs]
- Das Review verlangt, dass eine laufende Aufgabe fünf Minuten Sperre übersteht. [docs]
- Eine Feldnotiz berichtet 18 Minuten Sperre auf einem iPhone ohne Ausfall: Bilder, IMU und Netz liefen weiter. Ein Lauf, ein Gerät, Sideload. Android ungeprüft. [community]
- Ein QR-Sideload zeigt laut Doku nicht das Verhalten eines Beta-Builds. [docs]

Ob der Ton bei gesperrtem Handy spielt, ist damit weiter offen, aber nicht aussichtslos.

Ein Kniff für den Zweifelsfall: Die Screen-Wake-Lock-API hält den Bildschirm an, dann schläft die WebView nicht. [web] Das kostet Akku und verträgt sich schlecht mit der Hosentasche. Nur als Ausweg, falls die Sperre den Ton wirklich stoppt.

## Vorschlag: ein Kanaltest statt Vermutungen

Als **C7** ausgearbeitet in [specs/kanaltest.md](../specs/kanaltest.md).

Der Knopf „Test tone in 10 s“ wird zu einem Test, der alle offenen Fragen in einem Lauf beantwortet. Handy sperren, 60 s warten, entsperren, Ergebnis lesen:

| Geprüft | Antwort auf |
|---|---|
| Web-Audio-Ton, vorgeplant auf der Audio-Uhr | Spielt der Ton, wenn JS steht? |
| Web-Audio-Ton, per Timer ausgelöst | Laufen Timer bei Sperre? |
| `<audio>`-Element | Umgeht es den Stummschalter? |
| `speechSynthesis` vorhanden und hörbar | Ist Sprache möglich? |
| `navigator.vibrate` vorhanden | Endgültiges Nein oder nicht |
| `navigator.wakeLock` vorhanden | Gibt es den Ausweg? |
| Größte Lücke eines 5-s-Takts | Wie lange schlief die WebView? |
| `isWearing` und `connectType` mit Uhrzeit | Kommt der Gerätestatus bei Sperre an? |

Das Ergebnis steht danach als Text auf der Handy-Seite. Einmal mit Sideload und einmal mit Beta-Build, auf iPhone und Android, jeweils mit Kopfhörer und ohne.

## Einordnung in die Pakete

- **Sofort möglich, ohne Hardware-Frage:** Bestätigungston beim Fahrtstart, längeres und höheres Tonmuster, Zustand des Audio-Kontexts beobachten. Das erweitert C2 in Paket 1.
- **Paket 2:** `isWearing` mit der Regel oben für B3, Alarm mit Vollbildrahmen und Text-Blinken (A2).
- **Nach dem Kanaltest:** vorgeplanter Ton, `<audio>`-Element, Sprache, Wake Lock.
- **Später:** IMU als „schaut hin“-Signal und Nicken als Quittung.
- **Nicht weiterverfolgen:** Vibration, Push, `notify` für den Alarm.

## Quellen

- Workspace: `docs/even-hub/platform.md` (Device APIs, Lifecycle, Motion), `widgets.md` (Notifications), `design/patterns.md` (Feedback and state)
- SDK 0.0.16: `node_modules/@evenrealities/even_hub_sdk/dist/index.d.ts`
- matic-even, gelesen am 13.12.2026: [Sensoren](https://github.com/maticsh/matic-even/blob/HEAD/docs/findings/sensors.md) (H6, H13, H14, H17), [Lifecycle](https://github.com/maticsh/matic-even/blob/HEAD/docs/findings/lifecycle.md) (H10, H15), [WebView](https://github.com/maticsh/matic-even/blob/HEAD/docs/findings/webview.md) (H22)
- Evens Feedback-Tracker (github.com/even-realities/feedback) enthält am 13.12.2026 keinen Eintrag zu Tonausgabe, Haptik oder Hintergrundbetrieb.
