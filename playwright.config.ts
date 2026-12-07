// Klicktests der SDT-Oberfläche (Playwright).
//   npm run test:klick          alle Tests, Browser unsichtbar
//   npm run test:klick:zeigen   mit sichtbarem Browser zum Zuschauen
//   npm run test:klick:bericht  Bericht mit Bildern im Browser öffnen
// Ohne ERPNext: Playwright startet selbst den Muster-Server (Port 8765) und die Oberfläche (Port 5173).
// Gegen eine echte Testversion: SDT_ADRESSE=http://localhost:8083 npm run test:klick
// (dann startet Playwright keine eigenen Server, Zugang über SDT_BENUTZER / SDT_PASSWORT).
import { defineConfig, devices } from "@playwright/test";

const echt = process.env.SDT_ADRESSE;
const adresse = echt || "http://localhost:5173";
// Eigener Browser (z. B. ohne Download-Möglichkeit): CHROME_PFAD=/pfad/zu/chrome
const browser = process.env.CHROME_PFAD ? { launchOptions: { executablePath: process.env.CHROME_PFAD } } : {};

export default defineConfig({
	testDir: "tests/klick",
	timeout: 30_000,
	retries: process.env.CI ? 1 : 0,
	reporter: [["list"], ["html", { outputFolder: "test-bericht", open: "never" }]],
	use: {
		baseURL: adresse,
		locale: "de-DE",
		screenshot: "on",
		trace: "retain-on-failure",
		...browser,
	},
	projects: [
		{ name: "rechner", use: { ...devices["Desktop Chrome"], ...browser } },
		{ name: "handy", use: { ...devices["Pixel 7"], ...browser } },
	],
	webServer: echt
		? undefined
		: [
				{
					command: "node entwicklung/muster-server.mjs",
					port: 8765,
					reuseExistingServer: true,
					env: { SDT_APP: process.env.SDT_APP || "../sdt-app" },
				},
				{ command: "npx vite --port 5173 --strictPort", port: 5173, reuseExistingServer: true },
			],
});
