// Übergang: Link in die klassische Ansicht des Hintergrundsystems, solange es
// für etwas noch keine eigene SDT-Seite gibt. Nur im Testbetrieb auf diesem
// Rechner (dort liegt ERPNext auf dem Port der Oberfläche + 10, z. B. 8080 → 8090).
export function klassischUrl(pfad: string): string | null {
	const { hostname, port, protocol } = window.location;
	if (!["localhost", "127.0.0.1"].includes(hostname) || !port) return null;
	return `${protocol}//${hostname}:${Number(port) + 10}/desk/${pfad}`;
}

export const slug = (doctype: string) => doctype.toLowerCase().replace(/ /g, "-");
