// Gemeinsames für Anfragen, Angebote und Rechnungen: Typen, Status-Farben und Erklärungen.

export type BelegArt = "angebot" | "rechnung";
/** Auch Arbeitsaufträge werden mit dem Beleg-Editor angelegt. */
export type EditorArt = BelegArt | "auftrag";

export interface Position {
	leistung: string;
	name?: string;
	beschreibung: string;
	menge: number;
	einheit?: string;
	preis: number;
	summe?: number;
}

export interface Summen {
	netto: number;
	steuern: { text: string; betrag: number }[];
	brutto: number;
	kleinunternehmer: boolean;
}

export interface BelegZeile {
	name: string;
	kunde: string;
	kunde_name: string;
	datum: string;
	bis: string;
	betrag: number;
	offen?: number;
	status: string;
}

export interface ERechnung {
	art: string;
	gueltig: boolean;
	fehler: string[];
	xml: string | null;
}

export interface Beleg {
	art: BelegArt;
	name: string;
	kunde: string;
	kunde_name: string;
	datum: string;
	bis: string;
	notiz: string;
	status: string;
	entwurf: boolean;
	offen?: number;
	positionen: Position[];
	summen: Summen;
	pdf: string;
	rechnungen?: string[];
	angebote?: string[];
	auftraege?: string[];
	e_rechnung?: ERechnung | null;
	zahlungen?: { name: string; datum: string; betrag: number; art: string }[];
	darf_aendern: boolean;
}

export interface Leistung {
	code: string;
	name: string;
	beschreibung: string;
	einheit: string;
	preis: number;
}

/** Welcher Reiter gehört zu welcher Belegart, und wie heißen die Server-Aufrufe. */
export const ART = {
	angebot: {
		reiter: "angebote",
		einzahl: "Angebot",
		mehrzahl: "Angebote",
		neu: "Neues Angebot",
		dieses: "Dieses Angebot",
		erstes: "Erstes Angebot schreiben",
		datumText: "Angebotsdatum",
		liste: "sdt.belege.angebote_liste",
		ansehen: "sdt.belege.angebot_ansehen",
		speichern: "sdt.belege.angebot_speichern",
		bisText: "Gültig bis",
	},
	rechnung: {
		reiter: "rechnungen",
		einzahl: "Rechnung",
		mehrzahl: "Rechnungen",
		neu: "Neue Rechnung",
		dieses: "Diese Rechnung",
		erstes: "Erste Rechnung schreiben",
		datumText: "Rechnungsdatum",
		liste: "sdt.belege.rechnungen_liste",
		ansehen: "sdt.belege.rechnung_ansehen",
		speichern: "sdt.belege.rechnung_speichern",
		bisText: "Zahlbar bis",
	},
	auftrag: {
		reiter: "auftraege",
		einzahl: "Auftrag",
		mehrzahl: "Aufträge",
		neu: "Neuer Auftrag",
		dieses: "Diesen Auftrag",
		erstes: "Ersten Auftrag anlegen",
		datumText: "Beginn",
		liste: "sdt.auftraege.auftraege_liste",
		ansehen: "sdt.auftraege.auftrag_ansehen",
		speichern: "sdt.auftraege.auftrag_anlegen",
		bisText: "Fertig bis",
	},
} as const;

export const statusFarbe = (s: string) =>
	(
		({
			Bezahlt: "gruen",
			Angenommen: "gruen",
			"Ist Kunde": "gruen",
			"Angebot geschrieben": "gruen",
			"Überfällig": "rot",
			Abgelehnt: "rot",
			Abgesagt: "rot",
			Offen: "gelb",
			"Teilweise bezahlt": "gelb",
			Verschickt: "gelb",
			Neu: "blau",
			"In Kontakt": "gelb",
			Geplant: "blau",
			"Läuft": "blau",
			Fertig: "gruen",
			Abgebrochen: "grau",
			"In Arbeit": "gelb",
			"Verspätet": "rot",
			Erledigt: "gruen",
			Abgerechnet: "grau",
			Pausiert: "grau",
			Abgeschlossen: "grau",
		}) as Record<string, string>
	)[s] || "grau";

/** Was ein Status bedeutet und was man als Nächstes tun kann (Pop-up beim Klick auf die Marke). */
export const STATUS_HILFE: Record<string, string> = {
	Entwurf: "Noch nicht fertig. Du kannst alles ändern oder den Entwurf löschen. Erst mit „Fertigstellen“ bzw. „Buchen“ wird daraus ein gültiges Schreiben.",
	Verschickt: "Das Angebot ist fertig und kann an den Kunden gehen. Sagt er zu, machst du mit einem Klick die Rechnung daraus. Sagt er ab, markiere es als „Abgelehnt“.",
	Angenommen: "Der Kunde hat zugesagt und es gibt schon eine Rechnung dazu.",
	Abgelehnt: "Der Kunde hat abgesagt. Das Angebot bleibt zur Übersicht gespeichert.",
	Abgelaufen: "Das „Gültig bis“-Datum ist vorbei. Du kannst trotzdem noch eine Rechnung daraus machen.",
	Offen: "Die Rechnung ist gebucht, aber noch nicht (ganz) bezahlt. Wenn Geld kommt: „Zahlung erfassen“.",
	"Teilweise bezahlt": "Ein Teil ist schon bezahlt. Der Rest steht unter „Noch offen“.",
	"Überfällig": "Das Zahlungsziel ist vorbei und es ist noch Geld offen. Zeit für eine freundliche Erinnerung.",
	Bezahlt: "Alles bezahlt. Nichts mehr zu tun.",
	Storniert: "Dieses Schreiben wurde storniert und gilt nicht mehr.",
	Gutschrift: "Eine Gutschrift: Geld geht an den Kunden zurück.",
	Neu: "Gerade reingekommen. Melde dich beim Interessenten und setze dann auf „In Kontakt“.",
	"In Kontakt": "Ihr habt gesprochen. Als Nächstes: Angebot schreiben oder als Kunde anlegen.",
	"Angebot geschrieben": "Zu dieser Anfrage gibt es schon ein Angebot.",
	"Ist Kunde": "Aus der Anfrage ist schon ein Kunde geworden.",
	Abgesagt: "Daraus wird nichts. Die Anfrage bleibt zur Übersicht gespeichert.",
	Geplant: "Der Auftrag steht, die Arbeit hat noch nicht begonnen. Unter „Planen“ legst du fest, wann und wer.",
	"In Arbeit": "Der Beginn ist erreicht. Ist alles fertig, auf „Arbeit erledigt“ klicken.",
	"Verspätet": "„Fertig bis“ ist vorbei, aber die Arbeit ist noch nicht als erledigt gemeldet. Neu planen oder erledigt melden.",
	Erledigt: "Die Arbeit ist fertig. Jetzt die Rechnung schreiben.",
	Abgerechnet: "Die Rechnung ist gebucht. Für diesen Auftrag ist nichts mehr zu tun.",
	Pausiert: "Der Auftrag ruht gerade.",
	"Läuft": "Hier wird noch gemessen oder gearbeitet. Ist alles erledigt, auf „Fertig“ klicken.",
	Fertig: "Abgeschlossen. Du kannst es jederzeit wieder öffnen.",
	Abgebrochen: "Wurde abgebrochen und zählt nicht mehr mit.",
	Abgeschlossen: "Der Auftrag wurde abgeschlossen.",
};

export function heute(): string {
	const d = new Date();
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function plusTage(iso: string, tage: number): string {
	const d = new Date(iso + "T12:00:00");
	d.setDate(d.getDate() + tage);
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
