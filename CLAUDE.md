# New-SDT – Hinweise für Claude

- Eigene SDT-Oberfläche (Vue 3 + Vite + TypeScript, vue-router, lucide-vue-next). Hintergrund ist ERPNext aus Repo `chripos/sdt-app`; Zugriff **nur** über HTTP-API (`src/api.ts`), nie ERPNext-Code oder -Design übernehmen (Lizenztrennung, siehe LICENSE).
- Texte in einfachem Deutsch, Namen im Code deutsch. Nutzer sind Laien.
- Branchen strikt getrennt: Reiter, Begriffe und Erklärtexte kommen vom Server (`sdt.oberflaeche.sitzung` in sdt-app), nie fest im Code eine Branche annehmen.
- Startdaten: ein Aufruf `sdt.oberflaeche.sitzung` (Benutzer, Betrieb, Reiter, Erklärungen, CSRF-Token). Ändernde Aufrufe mit `senden()` (POST + CSRF).
- Eigene gebaute Dateien liegen unter `/_sdt/` (Vite `assetsDir`), denn `/assets` gehört ERPNext.
- Türsteher: `docker/nginx.conf.template`. Neue ERPNext-Pfade nur bewusst freigeben.
- Prüfen: `npm run build` (inkl. vue-tsc). Ansehen ohne ERPNext: `npm run dev:muster` + `npm run dev`. Musterdaten `entwicklung/muster-sitzungen.json` werden aus den echten Branchenpaketen erzeugt.
- Chris will nach jeder Etappe Bilder sehen und sein OK geben, bevor es weitergeht.
