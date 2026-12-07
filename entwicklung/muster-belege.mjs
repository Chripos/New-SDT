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
	dachdecker: { anfragen: [], angebote: [], rechnungen: [] },
	massage: { anfragen: [], angebote: [], rechnungen: [] },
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
	if (b.art === "angebot") return b.abgelehnt ? "Abgelehnt" : b.rechnungen.length ? "Angenommen" : "Verschickt";
	if (b.offen <= 0) return "Bezahlt";
	if (b.bis < heute()) return "Überfällig";
	return b.offen < b.summen.brutto ? "Teilweise bezahlt" : "Offen";
}
function neu(betrieb, art, kunde, kunde_name, datum, roh, extra = {}) {
	const pos = positionen(betrieb, roh);
	const b = {
		art, name: art === "angebot" ? `ANG-2026-00${++nr.angebot}` : `${betrieb === "massage" ? "MS" : "MD"}-2026-00${++nr.rechnung}`,
		kunde, kunde_name, datum, bis: plus(datum, art === "angebot" ? 30 : 14), notiz: "", entwurf: true,
		positionen: pos, summen: summen(betrieb, pos), rechnungen: [], angebote: [], zahlungen: [], offen: 0, ...extra,
	};
	store[betrieb][art === "angebot" ? "angebote" : "rechnungen"].unshift(b);
	return b;
}
function buchen(b) {
	b.entwurf = false;
	if (b.art === "rechnung") b.offen = b.summen.brutto;
}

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
