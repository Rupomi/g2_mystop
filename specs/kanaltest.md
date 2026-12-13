# C7: Kanaltest mit gesperrtem Handy

Status: Entwurf, bereit zur Umsetzung nach Paket 1 (13.12.2026). Herkunft: [discovery/runde-3-alarmkanaele.md](../discovery/runde-3-alarmkanaele.md), Abschnitt „Vorschlag: ein Kanaltest statt Vermutungen“.

Umfang: **C7**. Die ID setzt die Reihe C1 bis C6 aus Runde 2 fort.

## Problem

My Stop verspricht einen Hinweis zur richtigen Zeit. Unterwegs steckt das Handy gesperrt in der Tasche. Ob dann noch etwas ankommt, weiß heute niemand:

- **Für den Fahrgast:** Der Knopf „Test tone in 10 s“ sagt nur, ob ein Ton zehn Sekunden nach dem Tipp spielt. Zehn Sekunden reichen kaum, um das Handy zu sperren, und das Ergebnis („Tone played · on time · page hidden.“) beantwortet die eigentliche Frage nicht: Weckt mich das Handy, wenn es gesperrt ist?
- **Für uns:** Runde 2 und Runde 3 enden mit derselben Liste offener Fragen. Laufen Timer bei Sperre weiter? Spielt ein Ton? Friert das Band auf der Brille ein? Kommt der Gerätestatus an? Jede dieser Fragen entscheidet über einen geplanten Baustein (vorgeplanter Ton, Sprache, `<audio>`-Element, Wake Lock, B3), und keine lässt sich im Simulator klären.

## Lösung

Der Testknopf wird zu einem Test, der eine Fahrt mit gesperrtem Handy nachstellt und danach in einem Satz sagt, was er gezeigt hat.

- Der Fahrgast tippt auf „Test with locked phone“, sperrt das Handy und wartet anderthalb Minuten.
- In dieser Zeit versucht das Handy vier Signale, die sich im Klang unterscheiden: einen Piepton, zwei, drei und eine Stimme. Jedes kommt über einen anderen technischen Weg.
- Die Brille zählt währenddessen im Band mit. Bleibt der Zähler stehen, ist das Band bei Sperre eingefroren.
- Nach dem Entsperren fragt die Seite, was zu hören war, und sagt dann in einem Satz, ob dieses Handy gesperrt wecken kann.
- Darunter steht ein Protokoll als markierbarer Text. Es hält fest, was die Seite selbst messen konnte, und lässt sich kopieren und weitergeben.

## Nutzergeschichten

1. Als Fahrgast möchte ich vor der ersten Fahrt prüfen, ob mein Handy mich gesperrt weckt, damit ich weiß, ob ich mich auf den Ton verlassen kann.
2. Als Fahrgast möchte ich genug Zeit haben, das Handy nach dem Tipp zu sperren und einzustecken, damit der Test die Lage unterwegs nachstellt.
3. Als Fahrgast möchte ich sofort nach dem Tipp einen kurzen Ton hören, damit ich weiß, dass der Test läuft und wie laut das Handy gerade ist.
4. Als Fahrgast möchte ich die Signale am Klang auseinanderhalten können, damit ich nachher sagen kann, welche ankamen.
5. Als Fahrgast möchte ich auf der Brille sehen, dass der Test läuft, damit ich merke, ob die Anzeige bei gesperrtem Handy stehen bleibt.
6. Als Fahrgast möchte ich nach dem Entsperren ein Ergebnis in einem Satz lesen, damit ich kein Protokoll deuten muss.
7. Als Fahrgast möchte ich gesagt bekommen, wenn der Test nichts aussagt, weil ich das Handy nicht gesperrt habe, damit ich kein falsches Vertrauen fasse.
8. Als Fahrgast, dessen Handy gesperrt stumm blieb, möchte ich lesen, was das für die Fahrt heißt, damit ich mich auf die Brille einstelle.
9. Als Fahrgast mit Kopfhörern möchte ich den Test mit Kopfhörern laufen lassen können, damit ich weiß, ob der Ton dort ankommt.
10. Als Fahrgast möchte ich den Test abbrechen können, damit ich nicht anderthalb Minuten warten muss, wenn ich es mir anders überlege.
11. Als Fahrgast möchte ich das Ergebnis auch dann sehen, wenn die Seite während der Sperre neu geladen wurde, damit der Test nicht ohne Antwort endet.
12. Als Fahrgast möchte ich während einer laufenden Fahrt keinen Test starten können, damit der Test das Band der Fahrt nicht überschreibt.
13. Als Tester vor dem Store-Review möchte ich einen Lauf über fünf Minuten starten können, damit ich die Sperrdauer des Reviews nachstelle.
14. Als Entwickler möchte ich ein Protokoll, das ich als Text aus der Seite kopieren kann, damit ich Läufe auf iPhone und Android, mit Sideload und Beta-Build vergleichen kann.
15. Als Entwickler möchte ich im Protokoll sehen, wie lange Timer und Audio-Uhr standen, damit ich weiß, ob ein vorgeplanter Ton eine Sperre übersteht.
16. Als Entwickler möchte ich im Protokoll sehen, ob Sprache, Vibration und Wake Lock in dieser WebView vorhanden sind, damit ich darüber nicht mehr raten muss.
17. Als Entwickler möchte ich im Protokoll sehen, ob der Gerätestatus der Brille bei Sperre ankam, damit B3 auf einer Beobachtung steht.
18. Als Entwickler möchte ich den Test im Simulator per Demo-Flag starten können, damit Layout und Texte ohne Brille prüfbar sind.

## Umsetzungsentscheidungen

### Gestaltungsregeln

Es gelten die Regeln aus [paket-1-sicher-aussteigen.md](paket-1-sicher-aussteigen.md), Abschnitt „Gestaltungsregeln“: kein „·“ in neuen Texten, keine neuen Karten, Pills oder Überzeilen, keine Pfeile in Knöpfen, ganze Sätze. Der Test nutzt nur vorhandene Spurt-Komponenten: Knopf, Schalterzeile, Meldung, Feintext.

### Ablauf

Der Plan ist in Anteilen der Testdauer festgelegt. Bei 90 s:

| Zeit | Was passiert | Technischer Weg | Frage dahinter |
|---|---|---|---|
| 0 s | Kurzer Bestätigungston, Versuch einer Vibration | Web Audio direkt im Tipp, `navigator.vibrate` | Ist der Ton freigeschaltet? Vibriert diese WebView? |
| 20 s | Ein Piepton | Web Audio, beim Tipp auf der Audio-Uhr vorgeplant | Spielt ein vorgeplanter Ton, auch wenn JS steht? |
| 40 s | Zwei Pieptöne | Web Audio, von einem Timer ausgelöst | Laufen Timer bei Sperre? |
| 60 s | Drei Pieptöne | `<audio>`-Element mit erzeugter WAV-Datei | Spielt ein Medienelement, auch bei Stummschalter? |
| 80 s | Stimme: „My Stop test“ | `speechSynthesis` | Ist Sprache möglich? |
| 90 s | Ende | | |

- Alle fünf Sekunden schreibt ein Takt die Uhrzeit mit. Die größte Lücke zeigt, wie lange die Seite schlief.
- Im selben Takt zählt das Band der Brille mit, etwa „Alert test, 35 s“. Jeder Send wird als gelungen oder gescheitert gezählt.
- Während des Tests werden Änderungen des Gerätestatus (verbunden, getragen) mit Uhrzeit mitgeschrieben. Die Seite bittet den Fahrgast nicht, die Brille abzunehmen. Wer es prüfen will, tut es von sich aus.
- Am Ende vergleicht die Seite, wie weit die Audio-Uhr gelaufen ist, mit der vergangenen Zeit.
- Der Tipp auf den Knopf ist die Geste, die Web Audio, das Medienelement und die Sprache freischaltet. Alle drei werden in diesem Tipp vorbereitet.
- Der Test spielt, was auch immer der Schalter „Tone“ sagt. Er ist dazu da, es herauszufinden.

### Zwei Längen

- „Test with locked phone“ läuft 90 s und ist der Hauptknopf.
- Darunter steht ein zweiter, schwächerer Knopf „Long test, 5 min“. Er nutzt denselben Plan, gestreckt auf 300 s. Das ist die Sperrdauer, die das Store-Review prüft.

### Texte auf dem Handy

Vor dem Start, als Feintext unter den Knöpfen:

> Lock the phone after the tap and put it away. You should hear one beep, two beeps, three beeps and a voice.

Während des Tests steht statt der Knöpfe „Testing, lock the phone now.“ und ein Knopf „Stop test“.

Nach dem Test fragt die Seite „Which did you hear?“ mit vier Schalterzeilen: „One beep“, „Two beeps“, „Three beeps“, „A voice“. Darüber steht das Ergebnis als Spurt-Meldung:

| Lage | Ergebnis |
|---|---|
| Seite war nie verdeckt | „The phone was not locked, so this says nothing yet. Run the test again and lock the phone.“ |
| Verdeckt, noch nichts angekreuzt | „Tell us what you heard.“ |
| Verdeckt, mindestens ein Signal gehört | „This phone can alert you while locked.“ |
| Verdeckt, alle Schalter aus und „Nothing“ bestätigt | „This phone stayed silent while locked. On a ride, watch the glasses.“ |
| Seite wurde während des Tests neu geladen | „The page was reloaded during the test. That also happens on a ride, so watch the glasses.“ |

„Nothing“ ist ein eigener Knopf unter den vier Schaltern („I heard nothing“), damit „noch nicht geantwortet“ und „nichts gehört“ verschieden bleiben.

### Protokoll

Unter dem Ergebnis steht das Protokoll als markierbarer Text, eine Aussage je Zeile, ohne Trennpunkte. Beispiel:

```
Alert test, 13 Dec 2026 14:02, 90 s
iPhone, installed build
Page hidden for 81 s. Longest timer gap 5 s.
Audio clock ran 89 of 90 s.
One beep, scheduled: played.
Two beeps, timer: played, on time.
Three beeps, audio element: played, on time.
Voice: spoken, 1 s late.
Vibration: not available.
Wake lock: available.
Glasses: 18 of 18 updates sent.
Glasses status: connected, wearing changed 0 times.
Heard: one beep yes, two beeps yes, three beeps no, voice no.
```

- „played“ heißt hier: Die Seite hat den Ton abgesetzt und das Ende gemeldet bekommen. Ob er zu hören war, sagt nur die Zeile „Heard“.
- Die Zeile zum Gerät nennt die Plattform aus dem User-Agent und ob die Seite von einem Entwicklungsserver oder aus dem installierten Paket stammt. Mehr steht nicht darin: keine Seriennummer, kein Nutzer, kein Ort.
- Das Protokoll bleibt auf dem Handy. Es wird nirgends hingeschickt. Der Fahrgast kann es markieren und kopieren. Ein Teilen-Knopf entfällt, weil `navigator.share` in der WebView fehlt.
- Das letzte Protokoll bleibt stehen, bis ein neuer Test startet.

### Überleben eines Neuladens

- Start, Länge und jede Beobachtung gehen sofort in den Bridge-Speicher.
- Startet die Seite neu und findet einen Test, dessen Ende noch aussteht oder schon vorbei ist, zeigt sie das Ergebnis mit dem, was bis dahin mitgeschrieben wurde, und der Zeile „Page reloaded at 14:03.“
- Ein neu geladener Test wird nicht fortgesetzt. Die freigeschalteten Tonwege sind nach dem Neuladen verloren.

### Brille

- Der Test startet nur, wenn keine Fahrt läuft. Mit laufender Fahrt sind die Knöpfe nicht erreichbar.
- Das Band zeigt während des Tests eine Zeile: „Alert test, 35 s“. Am Ende zeigt es zehn Sekunden lang „Alert test done“ und kehrt dann zur vorherigen Ansicht zurück.
- Jede Geste auf der Brille bricht den Test ab und führt zurück. Der Doppeldruck gehört weiter dem System.
- Ist keine Brille verbunden, läuft der Test ohne Band. Das Protokoll sagt dann „Glasses: not connected.“

### Module und Nähte

- **Neues reines Modul für den Test.** Es kennt den Plan (was zu welchem Anteil der Dauer fällig ist), berechnet aus den mitgeschriebenen Beobachtungen die Lücken und baut Ergebnis und Protokoll. Eingabe ist ein schlichtes Objekt aus Beobachtungen, Ausgabe sind Texte. Das ist die eine Naht für die Tests.
- **`alert`** bekommt die drei neuen Ausgabewege (vorgeplanter Ton, Medienelement, Sprache) und meldet je Weg, was passiert ist, im selben Stil wie heute `ToneResult`. Der alte `testText` entfällt mit dem alten Knopf.
- **`store`** hält den laufenden Test und das letzte Protokoll.
- **`glasses`** nimmt den Gerätestatus an (`onDeviceStatusChanged`, vor dem Einbau die Deklaration in den SDK-Typen lesen) und zeigt die Testzeile im Band.
- **`app`** führt den Ablauf: Takt, fällige Schritte, Abbruch. Entscheidungen liegen im reinen Modul.
- **Handy-Seite:** Der Test steht dort, wo heute „Test tone in 10 s“ steht. Zieht die Seite Settings aus Paket 3 ein, zieht er mit. Was die Seite zeigt (Knöpfe, Schalter, Ergebnis, Protokollzeilen), liefert `phoneview` als Daten. `phone` und `spurt` machen daraus Markup.

### Demo-Flag

`?demo=1&alerttest=1` startet den Test beim Laden mit einer Dauer von 12 s. Im Simulator fehlt die Geste, also meldet das Protokoll blockierte Töne. Das genügt, um Ablauf, Band und Texte zu sehen. Das Flag kommt in die README und in die Liste der Demo-Flags in der CLAUDE.md, und `npm run shots` nimmt den Zustand auf.

Der Zähler im Band ist ein Text-Upgrade alle fünf Sekunden. Das liegt weit unter dem Sendebudget der Brille (ein Upgrade kostet an einem langsamen Tag etwa eine Viertelsekunde), als Schätzung, nicht gemessen.

## Testentscheidungen

**Was ein guter Test hier ist**

- Er prüft, welches Ergebnis und welches Protokoll aus gegebenen Beobachtungen entstehen, und welche Schritte zu einer gegebenen Zeit fällig sind.
- Er prüft kein HTML und spielt keinen Ton.

**Was getestet wird**

- **Das reine Testmodul:**
  - der Plan bei 90 s und bei 300 s
  - die größte Lücke im Takt, auch bei nur einem Eintrag
  - jede Zeile der Ergebnistabelle oben
  - das Protokoll für einen vollständigen Lauf, einen abgebrochenen und einen neu geladenen
  - „on time“ gegen „N s late“, mit derselben Schwelle von 2 s wie heute
  - das Protokoll enthält kein „·“
- **`alert`:** das Ergebnis je Ausgabeweg, wenn der Weg fehlt oder blockiert ist. Vorbild sind die bestehenden Tests zu `phoneAlert`.
- **`phoneview`:** was die Seite vor, während und nach dem Test zeigt, nach dem Vorbild der bestehenden Tests dort.
- **`store`:** ein gespeicherter Test in fremder Form zählt als „kein Test“, wie bei `asSettings`.

**Was nur auf dem Gerät prüfbar ist**

Der Zweck des Tests. Fertig ist die Änderung erst nach je einem Lauf mit gesperrtem Handy:

| Lauf | Gerät | Build | Ton über |
|---|---|---|---|
| 1 | iPhone | QR-Sideload | Lautsprecher |
| 2 | iPhone | Beta-Build, 5 min | Bluetooth-Kopfhörer, Stummschalter an |
| 3 | Android | Beta-Build, 5 min | Lautsprecher |

Die Protokolle dieser Läufe gehen in `discovery/runde-3-alarmkanaele.md` und, wo sie die Plattform betreffen, in die Plattform-Doku des Workspace.

## Nicht im Umfang

- **Folgen aus dem Ergebnis.** Der Test ändert nicht, wie der Alarm klingt oder über welchen Weg er kommt. Vorgeplanter Alarm, Medienelement, Sprache und Wake Lock sind eigene Änderungen nach den drei Läufen.
- **Das neue Tonmuster und der Bestätigungston beim Fahrtstart** aus Runde 3. Sie brauchen keinen Gerätetest und gehören zu C2.
- **Standort im Test.** Ein Abruf des Standorts wäre eine neue Nutzung und würde den Datenschutztext und den Berechtigungstext ändern.
- **Netz im Test.** Ob `fetch` bei Sperre läuft, bleibt offen. Ein Testabruf bei Transitous widerspricht der Regel, sparsam anzufragen. Die Timer-Lücke gibt einen Anhaltspunkt, eine Fahrt im Beta-Build die Antwort.
- **IMU.** Kopfhaltung und Nicken kommen später.
- **Ein Wake Lock anfordern.** Der Test meldet nur, ob es die Funktion gibt.
- **Protokoll versenden oder sammeln.** Es gibt keinen Server.
- **Push, Even-Hub-Portal und eine Versionserhöhung.**

## Weitere Hinweise

### Reihenfolge und Koordination

- Die Änderung berührt `alert`, `app`, `store`, `glasses`, `phoneview`, `phone`, `demo`, die README und die CLAUDE.md. Paket 1 arbeitet in denselben Dateien. Der Kanaltest beginnt deshalb erst, wenn Paket 1 abgeschlossen ist.
- Simulator und `npm run check` laufen nie parallel.

| Schritt | Berührt | Fertig, wenn |
|---|---|---|
| **S1** | reines Testmodul mit Tests | Tests grün |
| **S2** | `alert` (drei Wege) mit Tests, `store` | Tests grün |
| **S3** | `app` (Ablauf), `glasses` (Band, Gerätestatus), `phoneview` mit Tests, `phone`, `demo`, README, CLAUDE.md | `npm run check` grün; im Simulator im Tempo der Brille (`&link`) mit `?demo=1&alerttest=1` zählt das Band, und der Screenshot der WebView zeigt Ergebnis und Protokoll |
| **S4** | drei Läufe auf dem Gerät | Protokolle liegen in der Discovery |

- Jeder Schritt wird test-first gebaut.
- Der Simulator beweist Ablauf und Texte. Die Aussage des Tests entsteht erst in S4, und das muss die Übergabe so sagen.

### Annahmen, die S4 prüft

Diese Sätze stammen aus allgemeinem Web-Wissen oder aus Einzelbeobachtungen Dritter und sind in der Even-App ungeprüft:

- Web Audio startet vorgeplante Töne im Audio-Thread, unabhängig von JS-Timern.
- In Safari folgt Web Audio dem Stummschalter, ein Medienelement nicht.
- `speechSynthesis` gibt es in iOS-WebViews, in Android-WebViews meist nicht.
- `navigator.vibrate` gibt es auf iOS nicht.
- Ein Sideload lief auf einem iPhone 18 Minuten gesperrt ohne Lücke.

Widerlegt ein Lauf eine davon, wird der Satz in der Discovery berichtigt.
