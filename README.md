# Kritzel Studio

Ein Mehrspieler-Zeichenspiel im Browser. Eine Person zeichnet einen deutschen Begriff, die anderen raten im Chat. Jede Runde gibt allen Personen in der Zeichenreihenfolge einen Zug. Die Oberfläche lässt sich zwischen Deutsch und Englisch sowie hellem und dunklem Design umschalten.

## Lokal spielen

Voraussetzung ist Node.js 24 oder neuer. Im Projektordner ausführen:

```sh
cd app
npm ci
npm run dev
```

[Spiel öffnen](http://localhost:5173). Zum Ausprobieren zwei Browserfenster mit getrennten Spielsitzungen öffnen, zwei Namen eingeben und derselben Lobby beitreten. Die Person, die die Lobby erstellt hat, startet das Spiel.

Für einen Test mit dem Handy im selben WLAN startet `npm run dev -- --host 0.0.0.0` den Frontend-Server im lokalen Netz. Auf dem Handy die angezeigte Netzwerkadresse öffnen.

## Produktionsversion

```sh
cd app
npm run build
npm start
```

[Produktionsversion öffnen](http://localhost:8123). Der Node-Prozess liefert die gebaute Oberfläche und den WebSocket-Endpunkt auf demselben Port aus. `PORT` überschreibt den Standardport 8123. Alternativ startet `docker compose up --build` die Anwendung aus dem Projektstamm.

## Aufbau

- `app/client/rooms.jsx` enthält Einstieg, Lobby-Suche, Erstellung, Warteraum und Endergebnis.
- `app/client/play/` enthält Spieltisch, Werkzeugleiste, Chat und Timer. Die React-Komponenten abonnieren einzelne Zustandsfelder über `useSyncExternalStore`.
- `app/client/session.js` verwaltet Verbindungsstatus, Einladungen und Aktionen. Die Zeichenfläche verarbeitet Pointer-Ereignisse und Server-Pixel direkt. Eine lokale Vorschau überbrückt die Laufzeit bis zur Serverbestätigung.
- `app/server/` enthält den Spielserver, Wörterbuch, Punktevergabe und Sitzungsverwaltung. Lobbys leben im Arbeitsspeicher. Eine unterbrochene Sitzung kann bis zu drei Minuten lang wieder aufgenommen werden, sofern ein Platz verfügbar ist.
- `app/shared/` enthält Protokoll, Rasterisierung, horizontale Farbsegmente für laufende Striche und Lauflängencodierung für vollständige Leinwandbilder. Bei stark wechselnden Farben greift das Zeilenformat. Server und Client gemeinsam aus dieser Version betreiben.

## Tests

```sh
cd app
npm test
npx playwright install chromium firefox webkit
npm run test:e2e
```

Die Browser-Tests starten selbst einen Produktionsserver auf Port 8420. Sie spielen unter anderem zwei Züge mit getrennten Spielern, prüfen einzelne Bildpunkte nach Füllen und Undo und unterbrechen die Verbindung während einer Partie.

## Hosting

Für ein gemeinsames Deployment von Backend und Frontend den Produktionsserver oder Docker verwenden. Optional setzt `KRITZEL_ALLOWED_ORIGINS` die erlaubten Frontend-Origins als kommagetrennte Liste. Bei getrenntem Hosting setzt `KRITZEL_WS_URL` beim Build den öffentlichen WebSocket-Endpunkt. Ein HTTPS-Frontend braucht eine WSS-Adresse. Der mitgelieferte Pages-Workflow lässt sich nach Konfiguration eines externen Spielservers und der Repository-Variable `KRITZEL_WS_URL` manuell starten.

Kritzel Studio baut auf dem ursprünglichen Projekt Kritzel auf. Spielregeln, Wörterbuch, Hausillustration, Teile der Zeichenengine und die ursprünglichen Regressionstests stammen aus diesem Projekt.
