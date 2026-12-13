# Echte Gehzeit zur Haltestelle (Entwurf)

Status: grob, Discovery steht aus. Baut auf F-15 auf.

**Heute:** Quick ride nimmt Haltestellen im Umkreis von 800 m und rechnet die Gehzeit aus der Luftlinie (75 m/min, ×0,8). Abfahrten, die man bis dahin nicht mehr erreicht, fallen raus (`nearbyDepartures` in `src/app.ts`, `distM` aus `nearbyStops`).

**Idee:** Mit `/api/v1/one-to-many` die echte Gehzeit zu den bis zu 5 Haltestellen holen und damit sortieren und filtern. Das hilft dort, wo Luftlinie und Weg weit auseinanderliegen: an Flüssen, Gleisen, großen Bahnhöfen und Autobahnen.

**Offene Fragen für die Discovery:**
- Wie oft liegt die Luftlinie wirklich daneben? Kommt das in Hannover vor oder nur in Einzelfällen?
- Kostet der zusätzliche Aufruf spürbar Zeit, bevor die Liste auf der Brille steht? Fallback auf die Luftlinie, wenn er fehlschlägt oder zu langsam ist?
- Rollstuhl-Profil (F-36) auch hier?
- Was kann der Endpunkt genau (Parameter, Limits)? Ändert sich der Datenschutztext?
