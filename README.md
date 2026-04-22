# Lernprogramm PWA

## Projektubersicht

Dieses Projekt ist ein webbasiertes Lernprogramm als Progressive Web App und orientiert sich an den zentralen Anforderungen des Belegs:

- Lernprogramm als Webanwendung
- lokal gespeicherte Aufgaben im JSON-Format
- lokale Aufgaben mit Darstellung uber JS-Bibliotheken
- Aufgaben vom REST-Server
- serverseitiger Highscore mit PHP und SQLite
- PWA-Funktionalitat mit Offline-Unterstutzung fur die lokale App-Shell

## Umgesetzte Bereiche

- lokale Kategorie `Internet- und Webtechnologien`
- lokale Kategorie `Mathematik` mit KaTeX
- lokale Kategorie `Noten lernen` mit VexFlow
- REST-Kategorie fur externe Aufgaben vom Server
- serverseitiges Speichern von Ergebnissen in SQLite uber PHP
- serverseitiges Auslesen eines Highscores uber PHP
- PWA mit `manifest.webmanifest` und `sw.js`
- responsive Oberflache fur Desktop, Tablet und Smartphone
- Eingabe eines Spielernamens vor dem Start

## Projektstruktur

- `index.html` - Grundgerust der Anwendung
- `assets/css/styles.css` - Layout, Farben, Responsive Design
- `assets/js/app.js` - Start und Service-Konfiguration
- `assets/js/main.js` - Initialisierung, VexFlow-Laden, Service Worker
- `assets/js/model.js` - lokale Fragen, REST-Laden, REST-Prufung
- `assets/js/presenter.js` - Ablaufsteuerung und Eventlogik
- `assets/js/view.js` - DOM-Ausgabe, KaTeX, VexFlow, Highscore-Anzeige
- `assets/vendor/katex/*` - lokale KaTeX-Dateien fur Offline-Betrieb
- `assets/vendor/vexflow/*` - lokale VexFlow-Dateien fur Offline-Betrieb
- `data/questions.json` - lokal gespeicherte Fragen
- `server/rest_question.php` - PHP-Proxy fur externe Quiz-Fragen
- `server/rest_verify.php` - PHP-Proxy fur die Antwortprufung
- `server/save_result.php` - Ergebnisse serverseitig speichern
- `server/get_highscores.php` - Highscore serverseitig auslesen
- `server/db.php` - SQLite-Verbindung und Schema-Sicherung
- `server/schema.sql` - SQLite-Schema
- `sw.js` - Service Worker fur Caching und Offline-Betrieb

## REST-Server

Die REST-Kategorie nutzt den bereitgestellten Server `https://vogtserver.de:8888/api`.

Wegen CORS ruft der Browser den Server nicht direkt auf. Stattdessen nutzt das Projekt lokale PHP-Proxy-Dateien:

- `server/rest_question.php`
- `server/rest_verify.php`

Die PHP-Dateien leiten die Anfrage an folgende Endpunkte weiter:

- `GET https://vogtserver.de:8888/api/quizzes?page=...&size=...`
- `POST https://vogtserver.de:8888/api/quizzes/{id}/solve`

### Wie die REST-Kategorie arbeitet

1. Nutzer wahlt die REST-Kategorie.
2. `model.js` ruft uber den lokalen PHP-Proxy zufallige Fragen vom externen REST-Server ab.
3. Die App zeigt Frage und Antwortmoglichkeiten an.
4. Nach der Auswahl sendet die App den gewahlten Antwortindex an den Pruf-Endpunkt.
5. Der Server antwortet, ob die Antwort korrekt war.

## Highscore

Die Ergebnisse werden serverseitig gespeichert:

- `server/save_result.php` speichert Spielername, Kategorie, richtige Antworten, falsche Antworten und Quote
- `server/get_highscores.php` liefert die Top-5-Ergebnisse wieder aus
- die Anzeige erscheint rechts im Bereich `Highscore`

## PWA und Offline

Die Anwendung besitzt:

- `manifest.webmanifest` fur Installation
- `sw.js` als Service Worker
- Caching der lokalen App-Shell
- lokale KaTeX- und VexFlow-Dateien fur robusteren Offline-Betrieb

Nach dem ersten Laden sollte sich die App in Chromium/Chrome mit aktivierter Offline-Option in den Entwicklertools erneut laden lassen.

Wichtig:

- die lokalen Kategorien funktionieren offline nach dem ersten Laden
- REST-Aufgaben benotigen Netzwerkzugriff
- Highscore-Funktionen benotigen einen laufenden PHP-Server

## Start

1. Projektordner in Visual Studio Code oder XAMPP offnen
2. Projekt uber Apache/XAMPP oder einen PHP-Server starten, nicht nur uber `Live Server`
3. Beispiel: `php -S localhost:8000`
4. Danach `http://localhost:8000` im Browser offnen

## Hinweise

- fur die REST-Kategorie werden Fragen vom Server geholt und serverseitig gepruft
- fur die lokalen Kategorien liegen die Aufgaben in `data/questions.json`
- KaTeX und VexFlow sind lokal eingebunden und werden durch den Service Worker mit gecacht
- getestet werden sollte in aktuellen Versionen von Chrome/Chromium und Firefox

## Fur die Abgabe erklaren konnen

- warum Fragen lokal in JSON gespeichert sind
- wie KaTeX und VexFlow in den lokalen Kategorien eingesetzt werden
- wie die REST-Kategorie Fragen vom Server holt
- wie Highscores serverseitig mit PHP und SQLite gespeichert werden
- wie Manifest und Service Worker die PWA-Funktionalitat unterstutzen
- welche Teile offline funktionieren und warum REST/Highscore weiterhin den Server brauchen
