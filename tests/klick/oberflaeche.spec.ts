// Klicktests: Anmeldung, Reiter je Branche, Erklärungen, Kunden.
// Grundregeln aus dem Projekt, die hier geprüft werden:
//  - Jede Branche sieht nur ihre eigene Welt (Reiter und Begriffe).
//  - Wer allein arbeitet, sieht keinen Reiter „Mitarbeiter“.
//  - Alles, was wie ein Knopf aussieht, führt zu etwas (Erklär-Fenster, Formular oder Seite).
//  - ERPNext-Pfade (/app, /desk) sind für Nutzer nicht erreichbar.
import { expect, test } from "@playwright/test";
import { anmelden, echt, erwarteteSitzung, konsoleBeobachten, seitenleiste, sitzungen, type Betrieb } from "./hilfen";

const BETRIEBE: Betrieb[] = echt ? ["dachdecker"] : ["dachdecker", "massage"];

test("Falsches Passwort zeigt eine verständliche Meldung", async ({ page }) => {
	await page.goto("/anmelden");
	await page.getByPlaceholder("name@betrieb.de").fill("niemand@example.de");
	await page.locator('input[type="password"]').fill("falsch");
	await page.getByRole("button", { name: /anmelden/i }).click();
	const meldung = page.getByRole("alert");
	await expect(meldung).toBeVisible();
	// Keine englischen Fehlertexte aus ERPNext für Laien
	await expect(meldung).not.toContainText(/Invalid|credentials|Error/i);
});

test("Ohne Anmeldung führt jede Adresse zur Anmeldung", async ({ page }) => {
	await page.goto("/r/rechnungen");
	await expect(page).toHaveURL(/\/anmelden$/);
});

for (const b of BETRIEBE) {
	const s = sitzungen[b];

	test.describe(`${s.betrieb.branche} (${s.betrieb.firma})`, () => {
		test("Anmelden, Seitenleiste zeigt genau die Reiter der Branche", async ({ page }) => {
			const fehler = konsoleBeobachten(page);
			await anmelden(page, b);
			const soll: { label: string }[] = (await erwarteteSitzung(page, b)).reiter;
			const nav = await seitenleiste(page);
			for (const r of soll) await expect(nav.getByRole("link", { name: r.label, exact: true })).toBeVisible();
			await expect(nav.getByRole("link")).toHaveCount(soll.length);
			expect(fehler, "Fehler in der Browser-Konsole").toEqual([]);
		});

		test("Allein-Betrieb ohne Reiter „Mitarbeiter“", async ({ page }) => {
			await anmelden(page, b);
			const nav = await seitenleiste(page);
			const mitarbeiter = nav.getByRole("link", { name: "Mitarbeiter", exact: true });
			if (s.betrieb.allein) await expect(mitarbeiter).toHaveCount(0);
			else await expect(mitarbeiter).toBeVisible();
		});

		test("Keine Wörter aus anderen Branchen auf Startseite und Reitern", async ({ page }) => {
			await anmelden(page, b);
			const fremd = b === "massage" ? /Dach|Aufmaß|Baustelle|Monteur/ : /Klient|Massage|Behandlung|Termine/;
			await expect(page.locator("main")).not.toContainText(fremd);
			const nav = await seitenleiste(page);
			await expect(nav).not.toContainText(fremd);
		});

		test("Jeder Reiter öffnet sich und erklärt sich selbst", async ({ page }) => {
			const fehler = konsoleBeobachten(page);
			await anmelden(page, b);
			const soll: { id: string; label: string }[] = (await erwarteteSitzung(page, b)).reiter;
			for (const r of soll.filter((x) => x.id !== "start")) {
				const nav = await seitenleiste(page);
				await nav.getByRole("link", { name: r.label, exact: true }).click();
				await expect(page.getByRole("heading", { level: 1 }).first()).toHaveText(r.label);
				// Seite darf nicht leer sein: mindestens ein Erklärsatz oder Inhalt
				await expect(page.locator("main")).not.toBeEmpty();
				const fragezeichen = page.getByTitle(`Was ist ${r.label}?`);
				if (await fragezeichen.count()) {
					await fragezeichen.click();
					await expect(page.getByRole("dialog")).toBeVisible();
					await page.keyboard.press("Escape");
					if (await page.getByRole("dialog").isVisible()) await page.getByRole("dialog").getByRole("button").first().click();
				}
			}
			expect(fehler, "Fehler in der Browser-Konsole").toEqual([]);
		});

		test("Startseite: jede Kachel führt zum passenden Reiter", async ({ page }) => {
			await anmelden(page, b);
			const kacheln = page.locator("a.kachel");
			const anzahl = await kacheln.count();
			expect(anzahl).toBeGreaterThan(0);
			for (let i = 0; i < anzahl; i++) {
				const kachel = page.locator("a.kachel").nth(i);
				const ziel = await kachel.getAttribute("href");
				await kachel.click();
				await expect(page).toHaveURL(new RegExp(`${ziel}$`));
				await page.goto("/");
			}
		});

		test("ERPNext bleibt unsichtbar: /app und /desk führen zur SDT-Startseite", async ({ page }) => {
			await anmelden(page, b);
			for (const pfad of ["/app", "/desk", "/app/sales-invoice"]) {
				await page.goto(pfad);
				await expect(page).not.toHaveURL(/\/(app|desk)/);
			}
		});

		test("Abmelden und wieder Anmeldeseite", async ({ page }) => {
			await anmelden(page, b);
			await page.getByRole("button", { name: "Abmelden" }).click();
			await expect(page).toHaveURL(/\/anmelden$/);
		});
	});
}

test.describe("Kunden (Dachdecker)", () => {
	test.skip(echt, "legt Daten an – nur gegen den Muster-Server");

	test("Suchen, öffnen, neuen Kunden anlegen", async ({ page }, info) => {
		const neuerName = `Klicktest Kundin ${info.project.name} ${Date.now()}`;
		const fehler = konsoleBeobachten(page);
		await anmelden(page, "dachdecker");
		await page.goto("/r/kunden");
		await page.getByRole("searchbox").fill("Becker");
		await expect(page.getByRole("button", { name: /Familie Becker/ })).toBeVisible();
		await expect(page.getByRole("button", { name: /Hausverwaltung/ })).toHaveCount(0);
		await page.getByRole("button", { name: /Familie Becker/ }).click();
		await expect(page.getByRole("heading", { level: 1 })).toContainText("Familie Becker");

		await page.goto("/r/kunden");
		await page.getByRole("button", { name: /anlegen/ }).first().click();
		const fenster = page.getByRole("dialog");
		await expect(fenster).toBeVisible();
		// Name ist Pflicht: ohne Namen darf nichts gespeichert werden
		await fenster.getByRole("button", { name: /Speichern|Anlegen/ }).click();
		await expect(fenster).toBeVisible();
		await fenster.getByPlaceholder("z. B. Anna Schmidt").fill(neuerName);
		await fenster.getByLabel("PLZ").fill("40210");
		await fenster.getByLabel("Ort").fill("Düsseldorf");
		await fenster.getByRole("button", { name: /Speichern|Anlegen/ }).click();
		await expect(page.getByRole("heading", { level: 1 })).toContainText(neuerName);
		expect(fehler, "Fehler in der Browser-Konsole").toEqual([]);
	});

	test("Doppelter Name: Fenster bleibt offen und erklärt das Problem", async ({ page }) => {
		await anmelden(page, "dachdecker");
		await page.goto("/r/kunden");
		await page.getByRole("button", { name: /anlegen/ }).first().click();
		const fenster = page.getByRole("dialog");
		await fenster.getByPlaceholder("z. B. Anna Schmidt").fill("Familie Becker");
		await fenster.getByRole("button", { name: /Speichern|Anlegen/ }).click();
		await expect(fenster).toBeVisible();
		await expect(fenster).toContainText(/gibt es schon/);
	});
});
