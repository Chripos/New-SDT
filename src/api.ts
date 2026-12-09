// Alle Zugriffe auf ERPNext laufen über diese Datei.
// Die Oberfläche kennt nur die API (/api/…), nie die ERPNext-Seiten.

let csrf = "";

export function csrfSetzen(token: string | undefined) {
	csrf = token || "";
}

export class ApiFehler extends Error {
	constructor(
		message: string,
		public status: number,
	) {
		super(message);
	}
}

// Frappe packt Fehlermeldungen in _server_messages (JSON in JSON) oder exception.
function meldungAus(j: any, status: number): string {
	try {
		if (j?._server_messages) {
			const liste = JSON.parse(j._server_messages);
			const erste = JSON.parse(liste[0]);
			return String(erste.message || erste).replace(/<[^>]+>/g, "");
		}
	} catch {
		/* weiter unten */
	}
	if (j?.message && typeof j.message === "string") return j.message;
	if (j?.exception) return String(j.exception).split(":").slice(1).join(":").trim() || "Unbekannter Fehler";
	if (status === 401 || status === 403) return "Keine Berechtigung oder nicht angemeldet.";
	return "Der Server antwortet gerade nicht. Bitte gleich noch einmal versuchen.";
}

async function anfrage<T>(pfad: string, init: RequestInit = {}): Promise<T> {
	let r: Response;
	try {
		r = await fetch(pfad, {
			credentials: "same-origin",
			...init,
			headers: {
				Accept: "application/json",
				...(init.method && init.method !== "GET" ? { "X-Frappe-CSRF-Token": csrf } : {}),
				...(init.headers || {}),
			},
		});
	} catch {
		throw new ApiFehler("Keine Verbindung zum Server.", 0);
	}
	const j = await r.json().catch(() => ({}));
	if (!r.ok) throw new ApiFehler(meldungAus(j, r.status), r.status);
	return j.message as T;
}

/** Lesende Funktion aufrufen (GET). */
export function holen<T>(methode: string, args: Record<string, string> = {}): Promise<T> {
	const q = new URLSearchParams(args).toString();
	return anfrage<T>(`/api/method/${methode}${q ? "?" + q : ""}`);
}

/** Ändernde Funktion aufrufen (POST mit CSRF-Schutz). */
export function senden<T>(methode: string, args: Record<string, unknown> = {}): Promise<T> {
	return anfrage<T>(`/api/method/${methode}`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(args),
	});
}
