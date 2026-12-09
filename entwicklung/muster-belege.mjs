// Musterdaten für Anfragen, Angebote und Rechnungen (nur zum Entwickeln, ohne ERPNext).
// Bildet die Aufrufe aus sdt-app/apps/sdt/sdt/belege.py nach, mit einfachen Regeln.

const heute = () => new Date().toISOString().slice(0, 10);
const plus = (d, n) => {
	const x = new Date(d + "T12:00:00");
	x.setDate(x.getDate() + n);
	return x.toISOString().slice(0, 10);
};
const r2 = (n) => Math.round(n * 100) / 100;

const leistungen = {
	dachdecker: [
		{ code: "DACH-STEIL", name: "Steildach neu eindecken", beschreibung: "Tondachziegel inkl. Lattung", einheit: "m²", preis: 89 },
		{ code: "DACH-RINNE", name: "Dachrinne erneuern", beschreibung: "Zink, halbrund", einheit: "m", preis: 42.5 },
		{ code: "DACH-REP", name: "Reparatur Dachziegel", beschreibung: "", einheit: "Stück", preis: 18 },
		{ code: "STD-GESELLE", name: "Arbeitsstunde Geselle", beschreibung: "", einheit: "Std.", preis: 58 },
		{ code: "GERUEST", name: "Gerüst stellen", beschreibung: "Auf- und Abbau, 4 Wochen", einheit: "m²", preis: 9.5 },
	],
	massage: [
		{ code: "MAS-60", name: "Klassische Massage 60 Minuten", beschreibung: "", einheit: "Std.", preis: 75 },
		{ code: "MAS-30", name: "Rückenmassage 30 Minuten", beschreibung: "", einheit: "Stück", preis: 40 },
		{ code: "HAUSBESUCH", name: "Hausbesuch-Pauschale", beschreibung: "", einheit: "Stück", preis: 15 },
	],
};
const KLEIN = { dachdecker: false, massage: true };

let nr = { angebot: 20, rechnung: 30 };
const store = {
	dachdecker: { anfragen: [], angebote: [], rechnungen: [], auftraege: [] },
	massage: { anfragen: [], angebote: [], rechnungen: [], auftraege: [] },
};

function summen(betrieb, positionen) {
	const netto = r2(positionen.reduce((s, p) => s + p.menge * p.preis, 0));
	const ust = KLEIN[betrieb] ? 0 : r2(netto * 0.19);
	return { netto, steuern: ust ? [{ text: "Umsatzsteuer 19 %", betrag: ust }] : [], brutto: r2(netto + ust), kleinunternehmer: KLEIN[betrieb] };
}
function positionen(betrieb, roh) {
	return roh.map((p) => {
		const l = leistungen[betrieb].find((x) => x.code === p.leistung);
		const name = l ? l.name : (p.beschreibung || "").split("\n")[0];
		return { leistung: l ? l.code : "", name, beschreibung: p.beschreibung || "", menge: +p.menge, einheit: l ? l.einheit : "Stück", preis: +p.preis, summe: r2(p.menge * p.preis) };
	});
}
function status(b) {
	if (b.entwurf) return "Entwurf";
	if (b.art === "angebot") return b.abgelehnt ? "Abgelehnt" : b.rechnungen.length || b.auftraege.length ? "Angenommen" : "Verschickt";
	if (b.offen <= 0) return "Bezahlt";
	if (b.bis < heute()) return "Überfällig";
	return b.offen < b.summen.brutto ? "Teilweise bezahlt" : "Offen";
}
function neu(betrieb, art, kunde, kunde_name, datum, roh, extra = {}) {
	const pos = positionen(betrieb, roh);
	const b = {
		art, name: art === "angebot" ? `ANG-2026-00${++nr.angebot}` : `${betrieb === "massage" ? "MS" : "MD"}-2026-00${++nr.rechnung}`,
		kunde, kunde_name, datum, bis: plus(datum, art === "angebot" ? 30 : 14), notiz: "", entwurf: true,
		positionen: pos, summen: summen(betrieb, pos), rechnungen: [], angebote: [], auftraege: [], zahlungen: [], offen: 0, ...extra,
	};
	store[betrieb][art === "angebot" ? "angebote" : "rechnungen"].unshift(b);
	return b;
}
function buchen(b) {
	b.entwurf = false;
	if (b.art === "rechnung") b.offen = b.summen.brutto;
}

const MITARBEITER = {
	dachdecker: [{ benutzer: "chef@musterdach.example", name: "Max Mustermann" }, { benutzer: "jonas@musterdach.example", name: "Jonas Weber" }, { benutzer: "ali@musterdach.example", name: "Ali Yilmaz" }],
	massage: [{ benutzer: "lena@massage-sommer.example", name: "Lena Sommer" }],
};
let auftragNr = 40;
function auftragNeu(betrieb, kunde, kunde_name, pos, extra = {}) {
	const a = { name: `AUF-2026-00${++auftragNr}`, kunde, kunde_name, datum: heute(), beginn: "", ende: plus(heute(), 14), notiz: "", erledigt: false, erledigt_am: "", wer: [], positionen: pos, summen: summen(betrieb, pos), angebote: [], rechnungen: [], ...extra };
	store[betrieb].auftraege.unshift(a);
	return a;
}
function auftragStatus(betrieb, a) {
	const r = store[betrieb].rechnungen.find((x) => a.rechnungen.includes(x.name));
	if (r && !r.entwurf) return "Abgerechnet";
	if (a.erledigt) return "Erledigt";
	if (a.ende && a.ende < heute()) return "Verspätet";
	if (a.beginn && a.beginn <= heute()) return "In Arbeit";
	return "Geplant";
}
function auftragRechnung(betrieb, a) {
	if (a.rechnungen.length) return a.rechnungen[0];
	const r = neu(betrieb, "rechnung", a.kunde, a.kunde_name, heute(), a.positionen, { angebote: [...a.angebote], auftraege: [a.name] });
	a.rechnungen.push(r.name);
	for (const q of store[betrieb].angebote) if (a.angebote.includes(q.name)) q.rechnungen.push(r.name);
	return r.name;
}

// Projekte mit Aufmaß
const projekte = { dachdecker: [], massage: [] };
function zeileRechnen(z) {
	const n = +z.anzahl || 1, l = +z.laenge || 0, b = +z.breite || 0;
	let m = n, e = "Stück";
	if (l && b) [m, e] = [n * l * b, "m²"];
	else if (l || b) [m, e] = [n * (l || b), "m"];
	return { menge: Math.round((z.abzug ? -m : m) * 1000) / 1000, einheit: e };
}
function projektZusammen(betrieb, zeilen) {
	const m = new Map();
	for (const z of zeilen) {
		if (!z.leistung) continue;
		const l = leistungen[betrieb].find((x) => x.code === z.leistung);
		const s = m.get(z.leistung) || { leistung: z.leistung, name: l.name, menge: 0, einheit: l.einheit, aufmass_einheit: z.einheit, preis: l.preis, summe: 0 };
		s.menge += z.menge;
		m.set(z.leistung, s);
	}
	return [...m.values()].map((s) => ({ ...s, menge: r2(Math.max(0, s.menge)), summe: r2(Math.max(0, s.menge) * s.preis) }));
}
projekte.dachdecker.push({
	name: "PROJ-0007", titel: "Dach Becker, Lindenweg", kunde: "Familie Becker", adresse: "", notiz: "Satteldach, Neigung ca. 40°. Dachfenster bleibt.", status: "Läuft", datum: "2026-12-04",
	zeilen: [
		{ bezeichnung: "Dachfläche Süd", leistung: "DACH-STEIL", anzahl: 1, laenge: 11.5, breite: 6.2, abzug: false },
		{ bezeichnung: "Dachfläche Nord", leistung: "DACH-STEIL", anzahl: 1, laenge: 11.5, breite: 6.2, abzug: false },
		{ bezeichnung: "Dachfenster", leistung: "DACH-STEIL", anzahl: 1, laenge: 0.94, breite: 1.4, abzug: true },
		{ bezeichnung: "Traufe beidseitig", leistung: "DACH-RINNE", anzahl: 2, laenge: 11.5, breite: null, abzug: false },
		{ bezeichnung: "Gerüst Giebelseiten", leistung: "GERUEST", anzahl: 2, laenge: 9, breite: 7.5, abzug: false },
	].map((z) => ({ ...z, ...zeileRechnen(z) })),
}, { name: "PROJ-0006", titel: "Gartenhaus Kita Sonnenschein", kunde: "", adresse: "Am Spielplatz 4\n40764 Langenfeld", notiz: "", status: "Läuft", datum: "2026-12-02", zeilen: [] });

// Startbestand
(() => {
	const d = "dachdecker";
	let q = neu(d, "angebot", "Familie Becker", "Familie Becker", "2026-10-28", [{ leistung: "DACH-RINNE", menge: 24, preis: 42.5 }, { leistung: "GERUEST", menge: 80, preis: 9.5 }]);
	buchen(q);
	let r = neu(d, "rechnung", "Familie Becker", "Familie Becker", "2026-11-12", q.positionen, { angebote: [q.name] });
	buchen(r);
	q.rechnungen.push(r.name);
	q = neu(d, "angebot", "Hausverwaltung Nord GmbH", "Hausverwaltung Nord GmbH", "2026-11-25", [{ leistung: "DACH-STEIL", menge: 120, preis: 89 }, { leistung: "GERUEST", menge: 160, preis: 9.5 }]);
	buchen(q);
	r = neu(d, "rechnung", "Hausverwaltung Nord GmbH", "Hausverwaltung Nord GmbH", "2026-11-20", [{ leistung: "STD-GESELLE", menge: 16, preis: 58 }, { leistung: "", beschreibung: "Sturmschaden sichern\nNotabdichtung mit Folie", menge: 1, preis: 420 }],
		{ e_rechnung: { art: "XRechnung", gueltig: true, fehler: [], xml: "/files/muster.xml" } });
	buchen(r);
	r.zahlungen.push({ name: "ZE-0001", datum: "2026-11-28", betrag: r.offen, art: "Überweisung" });
	r.offen = 0;
	neu(d, "angebot", "Peter Schulz", "Peter Schulz", "2026-12-03", [{ leistung: "DACH-REP", menge: 12, preis: 18 }, { leistung: "STD-GESELLE", menge: 3, preis: 58 }]);
	r = neu("massage", "rechnung", "Julia Hoffmann", "Julia Hoffmann", "2026-11-18", [{ leistung: "MAS-60", menge: 1, preis: 75 }]);
	buchen(r);
	q = store.dachdecker.angebote.find((x) => x.kunde === "Hausverwaltung Nord GmbH" && !x.entwurf);
	const a1 = auftragNeu(d, q.kunde, q.kunde_name, q.positionen, { angebote: [q.name], beginn: plus(heute(), -2), ende: plus(heute(), 9),
		notiz: "Schlüssel beim Hausmeister (Herr Brandt, EG links).\nGerüst kommt Montag 7 Uhr.\nAlte Ziegel in Container, nicht auf den Hof.", wer: ["jonas@musterdach.example", "ali@musterdach.example"] });
	q.auftraege.push(a1.name);
	auftragNeu(d, "Peter Schulz", "Peter Schulz", [{ leistung: "DACH-REP", name: "Reparatur Dachziegel", beschreibung: "", menge: 6, einheit: "Stück", preis: 18, summe: 108 }], { beginn: plus(heute(), 3), ende: plus(heute(), 3), notiz: "Ziegel über der Gaube verrutscht", wer: ["jonas@musterdach.example"] });
	auftragNeu(d, "Familie Becker", "Familie Becker", [{ leistung: "STD-GESELLE", name: "Arbeitsstunde Geselle", beschreibung: "", menge: 4, einheit: "Std.", preis: 58, summe: 232 }], { beginn: plus(heute(), -6), ende: plus(heute(), -1), notiz: "Dachfenster abdichten" });
	store.dachdecker.anfragen.push(
		{ name: "CRM-LEAD-0004", titel: "Markus Neumann", person: "Markus Neumann", firma: "", telefon: "0170 9988776", email: "neumann@example.de", ort: "Hilden", wunsch: "Dach undicht über dem Badezimmer, Wasserfleck an der Decke. Bitte bald anrufen.", status: "Neu", datum: "2026-12-06", kunde: "" },
		{ name: "CRM-LEAD-0003", titel: "Kita Sonnenschein e. V.", person: "Frau Albers", firma: "Kita Sonnenschein e. V.", telefon: "02173 123456", email: "", ort: "Langenfeld", wunsch: "Flachdach Gartenhaus neu abdichten, ca. 25 m²", status: "In Kontakt", datum: "2026-12-01", kunde: "" },
		{ name: "CRM-LEAD-0001", titel: "Peter Schulz", person: "Peter Schulz", firma: "", telefon: "02173 55443", email: "", ort: "Monheim", wunsch: "Ziegel nach Sturm verrutscht", status: "Angebot geschrieben", datum: "2026-11-30", kunde: "Peter Schulz" },
	);
	store.massage.anfragen.push(
		{ name: "CRM-LEAD-0007", titel: "Sandra Klein", person: "Sandra Klein", firma: "", telefon: "0157 3344556", email: "", ort: "Köln", wunsch: "Termin für Rückenmassage, gern dienstags nachmittags", status: "Neu", datum: "2026-12-05", kunde: "" },
	);
})();

const ok = (message) => ({ status: 200, body: { message } });
const fehler = (text) => ({ status: 417, body: { _server_messages: JSON.stringify([JSON.stringify({ message: text })]) } });
const nichtDa = () => ({ status: 404, body: { exc_type: "DoesNotExistError" } });

function ansicht(b) {
	return { ...b, status: status(b), pdf: "/files/muster.pdf", darf_aendern: b.entwurf, e_rechnung: b.art === "rechnung" ? b.e_rechnung || null : undefined };
}
function zeile(b) {
	return { name: b.name, kunde: b.kunde, kunde_name: b.kunde_name, datum: b.datum, bis: b.bis, betrag: b.summen.brutto, offen: b.offen, status: status(b) };
}
const FILTER = {
	entwurf: (s) => s === "Entwurf",
	offen: (s, art) => (art === "angebot" ? s === "Verschickt" : ["Offen", "Teilweise bezahlt", "Überfällig"].includes(s)),
	angenommen: (s) => s === "Angenommen",
	abgelehnt: (s) => s === "Abgelehnt",
	ueberfaellig: (s) => s === "Überfällig",
	bezahlt: (s) => s === "Bezahlt",
};
const FILTER_ANFRAGE = {
	offen: (s) => ["Neu", "In Kontakt"].includes(s),
	neu: (s) => s === "Neu",
	erledigt: (s) => ["Angebot geschrieben", "Ist Kunde"].includes(s),
	abgesagt: (s) => s === "Abgesagt",
};

/** Für die Kunden-Ansicht: Angebote und Rechnungen eines Kunden. */
export function kundenBelege(betrieb, kunde) {
	const s = store[betrieb];
	return {
		angebote: s.angebote.filter((b) => b.kunde === kunde).map(zeile),
		rechnungen: s.rechnungen.filter((b) => b.kunde === kunde).map(zeile),
	};
}

export function belegeAufruf(methode, url, d, betrieb, kunden) {
	const s = store[betrieb];
	const q = (k) => url.searchParams.get(k) || "";
	const suche = q("suche").toLowerCase();
	const finden = (liste, name) => liste.find((b) => b.name === name);
	switch (methode) {
		case "leistungen":
			return ok(leistungen[betrieb]);
		case "angebote_liste":
		case "rechnungen_liste": {
			const art = methode.startsWith("angebote") ? "angebot" : "rechnung";
			const f = FILTER[q("filter")];
			const liste = (art === "angebot" ? s.angebote : s.rechnungen)
				.filter((b) => !f || f(status(b), art))
				.filter((b) => !suche || `${b.name} ${b.kunde_name}`.toLowerCase().includes(suche));
			return ok({ belege: liste.map(zeile), mehr: false });
		}
		case "angebot_ansehen":
		case "rechnung_ansehen": {
			const b = finden(methode.startsWith("angebot") ? s.angebote : s.rechnungen, q("name"));
			return b ? ok(ansicht(b)) : nichtDa();
		}
		case "angebot_speichern":
		case "rechnung_speichern": {
			const art = methode.startsWith("angebot") ? "angebot" : "rechnung";
			const daten = d.daten || {};
			const k = kunden.find((x) => x.name === daten.kunde);
			if (!k) return fehler("Bitte einen Kunden wählen.");
			const roh = (daten.positionen || []).filter((p) => p.leistung || p.beschreibung);
			if (!roh.length) return fehler("Bitte mindestens eine Position eintragen.");
			if (roh.some((p) => !(p.menge > 0))) return fehler("Position 1: Bitte eine Menge größer als 0 eingeben.");
			let b = d.name ? finden(art === "angebot" ? s.angebote : s.rechnungen, d.name) : null;
			if (b && !b.entwurf) return fehler("Schon fertig, nicht mehr änderbar.");
			if (!b) b = neu(betrieb, art, k.name, k.titel, daten.datum || heute(), []);
			const pos = positionen(betrieb, roh);
			Object.assign(b, { kunde: k.name, kunde_name: k.titel, datum: daten.datum, bis: daten.bis, notiz: daten.notiz || "", positionen: pos, summen: summen(betrieb, pos) });
			if (art === "rechnung" && k.typ === "Firma") b.e_rechnung = { art: "XRechnung", gueltig: false, fehler: [], xml: null };
			return ok(b.name);
		}
		case "angebot_fertig": {
			const b = finden(s.angebote, d.name);
			buchen(b);
			return ok(status(b));
		}
		case "rechnung_buchen": {
			const b = finden(s.rechnungen, d.name);
			const k = kunden.find((x) => x.name === b.kunde);
			if (b.e_rechnung && !k.steuer_id) {
				b.e_rechnung.fehler = ["Beim Kunden fehlt die USt-IdNr. Bitte beim Kunden eintragen."];
				return fehler("Die E-Rechnung ist noch nicht gültig: Beim Kunden fehlt die USt-IdNr.");
			}
			if (b.e_rechnung) Object.assign(b.e_rechnung, { gueltig: true, fehler: [], xml: "/files/muster.xml" });
			buchen(b);
			return ok({ status: status(b), e_rechnung: b.e_rechnung || null });
		}
		case "angebot_abgelehnt": {
			const b = finden(s.angebote, d.name);
			b.abgelehnt = true;
			return ok(status(b));
		}
		case "rechnung_aus_angebot": {
			const q2 = finden(s.angebote, d.name);
			if (q2.rechnungen.length) return ok(q2.rechnungen[0]);
			if (q2.auftraege.length) return ok(auftragRechnung(betrieb, finden(s.auftraege, q2.auftraege[0])));
			q2.entwurf = false;
			q2.abgelehnt = false;
			const r = neu(betrieb, "rechnung", q2.kunde, q2.kunde_name, heute(), q2.positionen, { angebote: [q2.name], notiz: q2.notiz });
			q2.rechnungen.push(r.name);
			return ok(r.name);
		}
		case "zahlung_erfassen": {
			const b = finden(s.rechnungen, d.name);
			const betrag = r2(+d.betrag || b.offen);
			if (betrag <= 0 || betrag > b.offen) return fehler(`Der Betrag muss zwischen 0,01 € und ${b.offen} € liegen.`);
			b.zahlungen.push({ name: `ZE-${Date.now()}`, datum: d.datum, betrag, art: d.art });
			b.offen = r2(b.offen - betrag);
			return ok({ status: status(b), offen: b.offen });
		}
		case "entwurf_loeschen": {
			const liste = d.art === "angebot" ? s.angebote : s.rechnungen;
			const i = liste.findIndex((b) => b.name === d.name && b.entwurf);
			if (i < 0) return fehler("Nur Entwürfe lassen sich löschen.");
			liste.splice(i, 1);
			return ok(true);
		}
		case "auftraege_liste": {
			const f = { offen: (x) => !["Erledigt", "Abgerechnet"].includes(x), erledigt: (x) => x === "Erledigt", abgerechnet: (x) => x === "Abgerechnet" }[q("filter")];
			const ich = Object.keys(MITARBEITER).length && q("meine") === "1" ? MITARBEITER[betrieb][0].benutzer : null;
			const name = (b) => MITARBEITER[betrieb].find((m) => m.benutzer === b)?.name || b;
			const liste = s.auftraege
				.filter((a) => !f || f(auftragStatus(betrieb, a)))
				.filter((a) => !ich || a.wer.includes(ich))
				.filter((a) => !suche || `${a.name} ${a.kunde_name}`.toLowerCase().includes(suche))
				.sort((x, y) => (q("filter") === "offen" ? x.ende.localeCompare(y.ende) : 0));
			return ok({ auftraege: liste.map((a) => ({ name: a.name, kunde: a.kunde, kunde_name: a.kunde_name, beginn: a.beginn, ende: a.ende, ort: kunden.find((k) => k.name === a.kunde)?.ort || "", wer: a.wer.map(name), betrag: a.summen.brutto, status: auftragStatus(betrieb, a) })), mehr: false });
		}
		case "auftrag_ansehen": {
			const a = finden(s.auftraege, q("name"));
			if (!a) return nichtDa();
			const k = kunden.find((x) => x.name === a.kunde) || {};
			return ok({ ...a, status: auftragStatus(betrieb, a), adresse: { strasse: k.strasse || "", plz: k.plz || "", ort: k.ort || "" }, telefon: k.telefon || "",
				wer: a.wer.map((b) => MITARBEITER[betrieb].find((m) => m.benutzer === b) || { benutzer: b, name: b }), pdf: "/files/muster.pdf",
				rechnungen: a.rechnungen.map((n) => { const r = finden(s.rechnungen, n); return { name: n, status: status(r), betrag: r.summen.brutto }; }), darf_aendern: true });
		}
		case "mitarbeiter":
			return ok(MITARBEITER[betrieb]);
		case "auftrag_anlegen": {
			const daten = d.daten || {};
			const k = kunden.find((x) => x.name === daten.kunde);
			if (!k) return fehler("Bitte einen Kunden wählen.");
			const roh = (daten.positionen || []).filter((p) => p.leistung || p.beschreibung);
			if (!roh.length) return fehler("Bitte mindestens eine Position eintragen.");
			const a = auftragNeu(betrieb, k.name, k.titel, positionen(betrieb, roh), { beginn: daten.datum || "", ende: daten.bis || "", notiz: daten.notiz || "" });
			return ok(a.name);
		}
		case "auftrag_aus_angebot": {
			const q2 = finden(s.angebote, d.name);
			if (q2.auftraege.length) return ok(q2.auftraege[0]);
			q2.entwurf = false; q2.abgelehnt = false;
			const a = auftragNeu(betrieb, q2.kunde, q2.kunde_name, q2.positionen, { angebote: [q2.name], notiz: q2.notiz });
			q2.auftraege.push(a.name);
			return ok(a.name);
		}
		case "auftrag_planen": {
			const a = finden(s.auftraege, d.name);
			const p2 = d.daten || {};
			if (p2.beginn && p2.ende && p2.ende < p2.beginn) return fehler("„Fertig bis“ darf nicht vor dem Beginn liegen.");
			Object.assign(a, { beginn: p2.beginn || "", ende: p2.ende || "", notiz: p2.notiz || "", wer: p2.wer || [] });
			return belegeAufruf("auftrag_ansehen", new URL(`http://x/?name=${encodeURIComponent(a.name)}`), {}, betrieb, kunden);
		}
		case "auftrag_erledigt": {
			const a = finden(s.auftraege, d.name);
			a.erledigt = !!d.erledigt;
			a.erledigt_am = a.erledigt ? heute() : "";
			return ok(auftragStatus(betrieb, a));
		}
		case "rechnung_aus_auftrag":
			return ok(auftragRechnung(betrieb, finden(s.auftraege, d.name)));
		case "projekte_liste": {
			const f = { laeuft: (x) => x === "Läuft", fertig: (x) => x === "Fertig" }[q("filter")];
			const liste = projekte[betrieb].filter((p) => !f || f(p.status)).filter((p) => !suche || `${p.titel} ${p.adresse}`.toLowerCase().includes(suche));
			return ok({ projekte: liste.map((p) => ({ name: p.name, titel: p.titel, kunde: p.kunde, kunde_name: p.kunde, ort: (p.adresse || kunden.find((k) => k.name === p.kunde)?.ort || "").split("\n").pop(), datum: p.datum, zeilen: p.zeilen.length, status: p.status })), mehr: false });
		}
		case "projekt_ansehen": {
			const p = finden(projekte[betrieb], q("name"));
			if (!p) return nichtDa();
			const k = kunden.find((x) => x.name === p.kunde);
			const adr = p.adresse || (k && k.strasse ? `${k.strasse}\n${k.plz} ${k.ort}` : "");
			const angebote = s.angebote.filter((b) => b.projekt === p.name);
			return ok({ ...p, kunde_name: p.kunde, adresse: adr, eigene_adresse: !!p.adresse,
				zeilen: p.zeilen.map((z) => ({ ...z, leistung_name: leistungen[betrieb].find((l) => l.code === z.leistung)?.name || "" })),
				zusammenfassung: projektZusammen(betrieb, p.zeilen),
				angebote: angebote.map((b) => ({ name: b.name, datum: b.datum, betrag: b.summen.brutto, status: status(b) })),
				auftraege: s.auftraege.filter((a) => a.angebote.some((n) => angebote.some((b) => b.name === n))).map((a) => a.name),
				rechnungen: s.rechnungen.filter((r) => r.angebote.some((n) => angebote.some((b) => b.name === n))).map((r) => ({ name: r.name, status: status(r), betrag: r.summen.brutto })),
				darf_aendern: true });
		}
		case "projekt_speichern": {
			const daten = d.daten || {};
			if (!daten.titel) return fehler("Bitte einen Namen eingeben.");
			let p = d.name ? finden(projekte[betrieb], d.name) : null;
			if (!p) { p = { name: `PROJ-00${10 + projekte[betrieb].length}`, status: "Läuft", datum: heute(), zeilen: [] }; projekte[betrieb].unshift(p); }
			if ((daten.zeilen || []).some((z) => +z.laenge < 0 || +z.breite < 0 || +z.anzahl < 0)) return fehler("Maße dürfen nicht negativ sein. Für Fenster, Türen usw. „Abzug“ ankreuzen.");
			Object.assign(p, { titel: daten.titel, kunde: daten.kunde || "", adresse: daten.adresse || "", notiz: daten.notiz || "" });
			if (daten.zeilen) p.zeilen = daten.zeilen.filter((z) => z.bezeichnung || z.leistung || z.laenge).map((z) => ({ ...z, ...zeileRechnen(z) }));
			return ok(p.name);
		}
		case "projekt_status": {
			const p = finden(projekte[betrieb], d.name);
			p.status = d.fertig ? "Fertig" : "Läuft";
			return ok(p.status);
		}
		case "angebot_aus_aufmass": {
			const p = finden(projekte[betrieb], d.name);
			if (!p.kunde) return fehler("Bitte zuerst beim Projekt einen Kunden eintragen.");
			const pos = projektZusammen(betrieb, p.zeilen).filter((x) => x.menge > 0);
			if (!pos.length) return fehler("Im Aufmaß ist noch keiner Zeile eine Leistung zugeordnet.");
			const b = neu(betrieb, "angebot", p.kunde, p.kunde, heute(), pos.map((x) => ({ leistung: x.leistung, menge: x.menge, preis: x.preis })), { projekt: p.name, notiz: `Grundlage: Aufmaß „${p.titel}“.` });
			return ok(b.name);
		}
		case "anfragen_liste": {
			const f = FILTER_ANFRAGE[q("filter")];
			const liste = s.anfragen.filter((a) => !f || f(a.status)).filter((a) => !suche || `${a.titel} ${a.telefon} ${a.ort}`.toLowerCase().includes(suche));
			return ok({ anfragen: liste.map((a) => ({ ...a, person: a.firma ? a.person : "", wunsch: (a.wunsch || "").split("\n")[0] })), mehr: false });
		}
		case "anfrage_ansehen": {
			const a = finden(s.anfragen, q("name"));
			if (!a) return nichtDa();
			const angebote = a.kunde ? s.angebote.filter((b) => b.kunde === a.kunde).map((b) => ({ name: b.name, datum: b.datum, betrag: b.summen.brutto, status: status(b) })) : [];
			return ok({ ...a, angebote, darf_aendern: true });
		}
		case "anfrage_speichern": {
			const daten = d.daten || {};
			if (!daten.person && !daten.firma) return fehler("Bitte einen Namen eingeben (Person oder Firma).");
			let a = d.name ? finden(s.anfragen, d.name) : null;
			if (!a) {
				a = { name: `CRM-LEAD-${String(Date.now()).slice(-4)}`, status: "Neu", datum: heute(), kunde: "" };
				s.anfragen.unshift(a);
			}
			Object.assign(a, daten, { titel: daten.firma || daten.person, person: daten.person || "" });
			return ok(a.name);
		}
		case "anfrage_status": {
			const a = finden(s.anfragen, d.name);
			a.status = { neu: "Neu", kontakt: "In Kontakt", abgesagt: "Abgesagt" }[d.status];
			return ok(a.status);
		}
		case "anfrage_zu_kunde": {
			const a = finden(s.anfragen, d.name);
			if (!a.kunde) {
				const titel = a.firma || a.person;
				if (!kunden.some((k) => k.name === titel))
					kunden.push({ name: titel, titel, typ: a.firma ? "Firma" : "Privat", telefon: a.telefon, email: a.email, strasse: "", plz: "", ort: a.ort, steuer_id: "", notiz: "", ansprechpartner: a.firma ? a.person : "" });
				a.kunde = titel;
			}
			a.status = "Ist Kunde";
			return ok(a.kunde);
		}
	}
	return null;
}
