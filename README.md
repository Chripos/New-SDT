# SDT · Super Duper Team – Oberfläche

Die eigene Oberfläche von SDT. **ERPNext läuft unsichtbar im Hintergrund** (Repo `sdt-app`) und liefert nur Daten über seine Schnittstelle. Nutzer sehen ausschließlich diese Oberfläche.

```
Browser / Handy / Desktop-App
        │
   SDT-Oberfläche (dieses Repo, Vue 3)
        │   nur /api, /assets, /files
   Türsteher (nginx, docker/nginx.conf.template)
        │
   ERPNext + apps/sdt  (Repo sdt-app, nicht von außen erreichbar)
```

## Stand: Etappe A (Gerüst)

- Anmeldung über die ERPNext-Schnittstelle (eigene SDT-Anmeldeseite)
- Große Kopfleiste mit Zahnrad-Logo, Schutzhinweis und „Intro“
- Seitenleiste mit genau den Reitern der eingestellten Branche (aus den Branchenpaketen in `sdt-app`)
- Startseite mit Kacheln, Reiter-Seiten mit Erklärtext (Inhalte folgen ab Etappe C)
- Türsteher: `/app`, `/desk`, `/login` von ERPNext sind nicht erreichbar, die Oberfläche leitet zur SDT-Startseite
- Handy-tauglich (Menü klappt ein)

## Entwickeln ohne ERPNext

```bash
npm install
npm run dev:muster     # Muster-Server auf Port 8765 (braucht ../sdt-app für Bilder/Video)
npm run dev            # Oberfläche auf http://localhost:5173
```

Anmelden: `chef@musterdach.example` (Dachdecker) oder `lena@massage-sommer.example` (Massage), Passwort `muster`.

Gegen ein echtes ERPNext: `SDT_ERP=http://localhost:8090 npm run dev` (Wartungszugang aus `sdt-app/docker`).

## Klicktests (Playwright)

Automatische Tests, die die Oberfläche wie ein Nutzer bedienen, auf Rechner und Handy:
Anmeldung, Reiter je Branche (keine fremden Branchenwörter, kein „Mitarbeiter“ bei Allein-Betrieben),
Erklär-Fenster, Kacheln der Startseite, Kunden suchen/anlegen, ERPNext-Pfade gesperrt, keine Fehler in der Konsole.

```bash
npx playwright install chromium   # einmalig, lädt den Test-Browser
npm run test:klick                # startet Muster-Server und Oberfläche selbst
npm run test:klick:zeigen         # mit sichtbarem Browser zum Zuschauen
npm run test:klick:bericht        # Bericht mit Bildern öffnen
```

Gegen eine echte Testversion (z. B. Gärtner auf Port 8083):
`SDT_ADRESSE=http://localhost:8083 SDT_BENUTZER=... SDT_PASSWORT=... npm run test:klick`
(Tests, die Daten anlegen, laufen dann nicht.)

## Bauen und starten (mit sdt-app)

```bash
docker build -f docker/Containerfile -t sdt-oberflaeche:dev .
# dann in sdt-app wie gewohnt: docker compose -f docker/compose.yaml --env-file docker/.env up -d
```

Die Oberfläche läuft dann auf <http://localhost:8080>, ERPNext selbst nur noch für Wartung auf <http://127.0.0.1:8090>.

## Lizenz

Alle Rechte vorbehalten, siehe [LICENSE](LICENSE).
