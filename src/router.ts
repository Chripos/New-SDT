import { createRouter, createWebHistory } from "vue-router";
import { sitzung, sitzungLaden } from "./sitzung";

const router = createRouter({
	history: createWebHistory(),
	routes: [
		{ path: "/anmelden", name: "anmelden", component: () => import("./ansichten/Anmelden.vue"), meta: { offen: true } },
		{ path: "/", name: "start", component: () => import("./ansichten/Start.vue") },
		{ path: "/r/:id", name: "reiter", component: () => import("./ansichten/Reiter.vue"), props: true },
		{ path: "/r/:id/:name", name: "eintrag", component: () => import("./ansichten/Reiter.vue"), props: true },
		// Alles andere (auch /app, /desk, /login von ERPNext) landet auf der Startseite.
		{ path: "/:pfad(.*)*", redirect: "/" },
	],
	scrollBehavior: () => ({ top: 0 }),
});

router.beforeEach(async (to) => {
	if (!sitzung.geladen) await sitzungLaden().catch(() => null);
	const d = sitzung.daten;
	if (!d.angemeldet && !to.meta.offen) return { name: "anmelden" };
	if (d.angemeldet && to.name === "anmelden") return { name: "start" };
	// Fehlt Firma oder Branche, führt SDT den Chef zuerst zur Einrichtung
	// (bis Etappe B die bestehende Einrichtungs-Seite, über den Türsteher erreichbar).
	if (d.angemeldet && d.einrichtung) {
		window.location.assign("/einrichtung");
		return false;
	}
	if (to.name === "reiter" && to.params.id === "start") return { name: "start" };
});

export default router;
