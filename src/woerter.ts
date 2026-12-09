import { computed } from "vue";
import { sitzung } from "./sitzung";

// Wörter der Branche (z. B. „Klient“ statt „Kunde“), kommen aus dem Branchenpaket.
export function useWoerter() {
	return computed(() => {
		const b = sitzung.daten.begriffe || {};
		const reiter = (id: string) => sitzung.daten.reiter?.find((r) => r.id === id)?.label;
		return {
			kunde: b.Customer || "Kunde",
			kunden: reiter("kunden") || b.Customers || "Kunden",
			anfrage: b.Lead || "Anfrage",
			anfragen: reiter("anfragen") || b.Leads || "Anfragen",
			/** „Arbeitsaufträge“ oder „Einsätze“ – Einzahl dazu */
			auftraege: reiter("auftraege") || "Arbeitsaufträge",
			auftrag: ({ "Arbeitsaufträge": "Arbeitsauftrag", "Einsätze": "Einsatz", "Aufträge": "Auftrag" } as Record<string, string>)[reiter("auftraege") || ""] || "Auftrag",
			/** Gibt es diesen Reiter in der Branche? (z. B. Massage ohne Angebote) */
			hat: (id: string) => !!reiter(id),
		};
	});
}
