// Muster-Server zum Entwickeln ohne ERPNext: beantwortet die wenigen API-Aufrufe
// der Oberfläche mit Musterdaten (Dachdecker und Massage, aus den echten Branchenpaketen).
//   npm run dev:muster   (Port 8765)   und daneben   npm run dev
// Anmelden: chef@musterdach.example oder lena@massage-sommer.example, Passwort „muster“.
// Bilder und Video kommen aus einem Checkout von sdt-app (SDT_APP=../sdt-app).
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";

const hier = dirname(fileURLToPath(import.meta.url));
const sitzungen = JSON.parse(readFileSync(join(hier, "muster-sitzungen.json"), "utf8"));
const sdtApp = process.env.SDT_APP || join(hier, "..", "..", "sdt-app");
const oeffentlich = join(sdtApp, "apps", "sdt", "sdt", "public");
const ueber = sitzungen.dachdecker.ueber;
// Musterkunden je Betrieb (streng getrennt: keine Dach-Kunden bei der Massage)
const kunden = {
	dachdecker: [
		{ name: "Familie Becker", titel: "Familie Becker", typ: "Privat", telefon: "0171 2345678", email: "becker@example.de", strasse: "Lindenweg 12", plz: "40764", ort: "Langenfeld", steuer_id: "", notiz: "Garage hinten, Leiter passt", ansprechpartner: "",
			rechnungen: [{ name: "MD-2026-0007", datum: "2026-11-12", betrag: 2380, offen: 2380, status: "Offen" }, { name: "MD-2026-0003", datum: "2026-06-02", betrag: 1190, offen: 0, status: "Bezahlt" }],
			angebote: [{ name: "ANG-2026-0011", datum: "2026-10-28", betrag: 2380, status: "Angenommen" }] },
		{ name: "Hausverwaltung Nord GmbH", titel: "Hausverwaltung Nord GmbH", typ: "Firma", telefon: "0211 998877", email: "technik@hv-nord.example", strasse: "Königsallee 5", plz: "40212", ort: "Düsseldorf", steuer_id: "DE812345678", notiz: "", ansprechpartner: "Sabine Kraus",
			rechnungen: [{ name: "MD-2026-0009", datum: "2026-11-20", betrag: 8925, offen: 0, status: "Bezahlt" }],
			angebote: [{ name: "ANG-2026-0014", datum: "2026-11-25", betrag: 14280, status: "Verschickt" }] },
		{ name: "Peter Schulz", titel: "Peter Schulz", typ: "Privat", telefon: "02173 55443", email: "", strasse: "Am Hang 3", plz: "40789", ort: "Monheim", steuer_id: "", notiz: "", ansprechpartner: "", rechnungen: [], angebote: [] },
	],
	massage: [
		{ name: "Julia Hoffmann", titel: "Julia Hoffmann", typ: "Privat", telefon: "0176 1112233", email: "julia.h@example.de", strasse: "Rosenstraße 8", plz: "50667", ort: "Köln", steuer_id: "", notiz: "10er-Karte, noch 6 Termine", ansprechpartner: "",
			rechnungen: [{ name: "MS-2026-0021", datum: "2026-11-18", betrag: 75, offen: 75, status: "Offen" }], angebote: [] },
		{ name: "Thomas Wagner", titel: "Thomas Wagner", typ: "Privat", telefon: "0221 445566", email: "", strasse: "", plz: "", ort: "Köln", steuer_id: "", notiz: "Rücken, Hausbesuch", ansprechpartner: "", rechnungen: [], angebote: [] },
	],
};
const offen = (k) => k.rechnungen.reduce((s, r) => s + (r.offen || 0), 0);
const umsatz = (k) => k.rechnungen.filter((r) => r.datum.startsWith("2026")).reduce((s, r) => s + r.betrag, 0);

const typen = { ".svg": "image/svg+xml", ".png": "image/png", ".mp4": "video/mp4", ".css": "text/css", ".js": "text/javascript" };

function json(res, status, daten, kopf = {}) {
	res.writeHead(status, { "Content-Type": "application/json", ...kopf });
	res.end(JSON.stringify(daten));
}

function datei(res, pfad) {
	if (!existsSync(pfad)) return json(res, 404, { exc_type: "DoesNotExistError" });
	res.writeHead(200, { "Content-Type": typen[extname(pfad)] || "application/octet-stream" });
	res.end(readFileSync(pfad));
}

function wer(req) {
	const m = /muster=(\w+)/.exec(req.headers.cookie || "");
	return m && sitzungen[m[1]] ? m[1] : null;
}

createServer((req, res) => {
	const url = new URL(req.url, "http://x");
	let body = "";
	req.on("data", (c) => (body += c));
	req.on("end", () => {
		const p = url.pathname;
		if (p === "/api/method/sdt.oberflaeche.sitzung") {
			const k = wer(req);
			return json(res, 200, { message: k ? sitzungen[k] : { angemeldet: false, ueber } });
		}
		if (p === "/api/method/login") {
			const { usr, pwd } = JSON.parse(body || "{}");
			const k = Object.keys(sitzungen).find((x) => sitzungen[x].benutzer.email === usr);
			if (!k || pwd !== "muster") return json(res, 401, { message: "Invalid login credentials", exc_type: "AuthenticationError" });
			return json(res, 200, { message: "Logged In" }, { "Set-Cookie": `muster=${k}; Path=/; HttpOnly; SameSite=Lax` });
		}
		if (p === "/api/method/logout") {
			if (req.headers["x-frappe-csrf-token"] !== "muster" && wer(req)) return json(res, 400, { exc_type: "CSRFTokenError" });
			return json(res, 200, { message: null }, { "Set-Cookie": "muster=; Path=/; Max-Age=0" });
		}
		const betrieb = wer(req);
		if (p.startsWith("/api/method/sdt.kunden.")) {
			if (!betrieb) return json(res, 403, { exc_type: "PermissionError" });
			const liste = kunden[betrieb];
			const daten = body ? JSON.parse(body) : {};
			if (p.endsWith(".liste")) {
				const q = (url.searchParams.get("suche") || "").toLowerCase();
				const treffer = liste.filter((k) => !q || [k.titel, k.telefon, k.email, k.ort].join(" ").toLowerCase().includes(q));
				return json(res, 200, { message: { kunden: treffer.map((k) => ({ name: k.name, titel: k.titel, typ: k.typ, telefon: k.telefon, email: k.email, ort: k.plz ? `${k.plz} ${k.ort}` : k.ort, offen: offen(k) })), mehr: false } });
			}
			if (p.endsWith(".ansehen")) {
				const k = liste.find((x) => x.name === url.searchParams.get("name"));
				if (!k) return json(res, 404, { exc_type: "DoesNotExistError" });
				return json(res, 200, { message: { ...k, darf_aendern: true, offen: offen(k), umsatz_jahr: umsatz(k) } });
			}
			if (req.headers["x-frappe-csrf-token"] !== "muster") return json(res, 400, { exc_type: "CSRFTokenError" });
			const d = daten.daten || {};
			if (!d.titel) return json(res, 417, { _server_messages: JSON.stringify([JSON.stringify({ message: "Bitte einen Namen eingeben." })]) });
			if (p.endsWith(".anlegen")) {
				if (liste.some((k) => k.titel === d.titel)) return json(res, 417, { _server_messages: JSON.stringify([JSON.stringify({ message: `„${d.titel}“ gibt es schon.` })]) });
				liste.push({ ...d, name: d.titel, rechnungen: [], angebote: [] });
				return json(res, 200, { message: d.titel });
			}
			if (p.endsWith(".aendern")) {
				const k = liste.find((x) => x.name === daten.name);
				Object.assign(k, d);
				return json(res, 200, { message: k.name });
			}
		}
		if (p.startsWith("/assets/sdt/")) return datei(res, join(oeffentlich, p.slice("/assets/sdt/".length)));
		if (p.startsWith("/files/")) return datei(res, join(oeffentlich, "img", p.slice("/files/".length)));
		json(res, 404, { exc_type: "DoesNotExistError", exception: "Muster-Server: " + p });
	});
}).listen(8765, () => console.log("Muster-Server läuft auf http://localhost:8765"));
