import { reactive } from "vue";
import { csrfSetzen, holen, senden } from "./api";

export interface Reiter {
	id: string;
	label: string;
	icon: string;
	hilfe?: string;
}

export interface Erklaerung {
	titel?: string;
	text: string;
	punkte?: string[];
}

export interface Sitzung {
	angemeldet: boolean;
	csrf?: string;
	benutzer?: { email: string; name: string; chef: boolean };
	betrieb?: { firma: string; branche: string; logo: string; allein: boolean };
	reiter?: Reiter[];
	erklaerungen?: Record<string, Erklaerung>;
	begriffe?: Record<string, string>;
	einrichtung?: boolean;
	intro?: boolean;
	ueber?: { name?: string; zeile?: string; version?: string };
}

export const sitzung = reactive<{ geladen: boolean; daten: Sitzung }>({
	geladen: false,
	daten: { angemeldet: false },
});

export async function sitzungLaden() {
	const d = await holen<Sitzung>("sdt.oberflaeche.sitzung");
	csrfSetzen(d.csrf);
	sitzung.daten = d;
	sitzung.geladen = true;
	return d;
}

export async function anmelden(email: string, passwort: string) {
	await senden("login", { usr: email, pwd: passwort });
	return sitzungLaden();
}

export async function abmelden() {
	await senden("logout").catch(() => null);
	return sitzungLaden();
}
