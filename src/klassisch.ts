// Übergang: Link in die klassische Ansicht des Hintergrundsystems, solange es
// für etwas noch keine eigene SDT-Seite gibt. Nur im Testbetrieb auf diesem
// Rechner (dort liegt ERPNext auf dem Port der Oberfläche + 10, z. B. 8080 → 8090;
// weitere Betriebe über „Meine Betriebe“: Oberfläche 8110 → ERPNext 8100).
const ERP_PORT: Record<string, number> = { "8110": 8100 };
export function klassischUrl(pfad: string): string | null {
	const { hostname, port, protocol } = window.location;
	const lokal = ["localhost", "127.0.0.1"].includes(hostname) || hostname.endsWith(".localhost");
	if (!lokal || !port) return null;
	return `${protocol}//${hostname}:${ERP_PORT[port] ?? Number(port) + 10}/desk/${pfad}`;
}

export const slug = (doctype: string) => doctype.toLowerCase().replace(/ /g, "-");
