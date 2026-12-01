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
		};
	});
}
