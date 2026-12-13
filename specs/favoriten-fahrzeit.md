# Fahrzeit direkt in der Favoritenliste (Entwurf)

Status: grob, Discovery steht aus.

**Heute:** Auf der Brille wischt man durch die Favoriten (bis zu 6). Erst ein Tippen zeigt die nächste Verbindung, ein zweites startet die Fahrt.

**Idee:** Schon in der Liste zu jedem Favoriten stehen haben, wann man ankommt, z. B. „Arbeit · an 08:12“. Möglich mit `/api/experimental/one-to-many-intermodal`: ein Aufruf für alle Ziele statt einer Verbindungssuche pro Favorit.

**Offene Fragen für die Discovery:**
- Was ist der eine Wert auf der Seite: Ankunftszeit, Fahrdauer oder Abfahrt in x Minuten?
- Passt das in das Textband unten links (324 px), ohne den Namen zu kürzen?
- Der Endpunkt ist experimentell: Wie fällt die App zurück? Reicht dann der heutige Ablauf?
- Gelten der feste Start und die Frühwarnung eines Favoriten auch hier?
- Lohnt sich das bei 1–2 Favoriten überhaupt, oder erst ab mehr?
