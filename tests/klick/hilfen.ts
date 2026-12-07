// Gemeinsame Helfer für die Klicktests.
import { expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const hier = dirname(fileURLToPath(import.meta.url));

export type Betrieb = "dachdecker" | "massage";

/** Musterdaten der Oberfläche (aus den echten Branchenpaketen erzeugt). */
export const sitzungen = JSON.parse(
	readFileSync(join(hier, "..", "..", "entwicklung", "muster-sitzungen.json"), "utf8"),
) as Record<Betrieb, any>;

/** Gegen eine echte Testversion (SDT_ADRESSE) mit eigenem Zugang, sonst Musterzugang. */
export const echt = !!process.env.SDT_ADRESSE;

export function zugang(b: Betrieb) {
	if (echt) return { email: process.env.SDT_BENUTZER || "", passwort: process.env.SDT_PASSWORT || "" };
	return { email: sitzungen[b].benutzer.email, passwort: "muster" };
}

/** Sammelt Fehler aus der Browser-Konsole, damit kein Test still an einem JS-Fehler vorbeiläuft. */
export function konsoleBeobachten(page: Page): string[] {
	const fehler: string[] = [];
	page.on("pageerror", (e) => fehler.push(`Seitenfehler: ${e.message}`));
	page.on("console", (m) => {
		if (m.type() === "error" && !/favicon|Failed to load resource/.test(m.text())) fehler.push(m.text());
	});
	return fehler;
}

export async function anmelden(page: Page, b: Betrieb) {
	const z = zugang(b);
	await page.goto("/anmelden");
	await page.getByPlaceholder("name@betrieb.de").fill(z.email);
	await page.locator('input[type="password"]').fill(z.passwort);
	await page.getByRole("button", { name: /anmelden/i }).click();
	await expect(page.getByRole("heading", { level: 1 })).toContainText(/Guten|Hallo|Moin|Abend|Morgen|Tag/);
}

/** Auf dem Handy ist die Seitenleiste eingeklappt: erst das Menü öffnen. */
export async function seitenleiste(page: Page) {
	const menue = page.getByRole("button", { name: "Menü öffnen" });
	if (await menue.isVisible()) await menue.click();
	return page.getByRole("navigation", { name: "Reiter" });
}

/** Die Sitzung, wie der Server sie gerade liefert (gegen eine echte Testversion maßgeblich). */
export async function erwarteteSitzung(page: Page, b: Betrieb) {
	if (!echt) return sitzungen[b];
	const antwort = await page.request.get("/api/method/sdt.oberflaeche.sitzung");
	return (await antwort.json()).message;
}
