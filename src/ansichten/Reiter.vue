<script setup lang="ts">
// Ein Reiter der Branche. In Etappe A nur Erklärung und Hinweis, Inhalte folgen ab Etappe C.
import { computed } from "vue";
import { ExternalLink } from "lucide-vue-next";
import Symbol from "../bausteine/Symbol.vue";
import { sitzung } from "../sitzung";

const props = defineProps<{ id: string }>();
const reiter = computed(() => sitzung.daten.reiter?.find((r) => r.id === props.id));
const erklaerung = computed(() => sitzung.daten.erklaerungen?.[props.id]);

// Übergang, solange ein Reiter noch keine eigene SDT-Seite hat: die fertige Liste
// im Hintergrundsystem öffnen. Nur im Testbetrieb auf diesem Rechner (dort liegt
// ERPNext auf dem Port der Oberfläche + 10, z. B. 8080 → 8090).
const klassisch = computed(() => {
	const r = reiter.value;
	const { hostname, port, protocol } = window.location;
	if (!r?.ziel || !["localhost", "127.0.0.1"].includes(hostname) || !port) return null;
	const slug = r.typ === "Page" ? r.ziel : r.ziel.toLowerCase().replace(/ /g, "-");
	return `${protocol}//${hostname}:${Number(port) + 10}/desk/${slug}`;
});

const ETAPPE: Record<string, string> = {
	kunden: "C", anfragen: "C", angebote: "C", rechnungen: "C",
	auftraege: "D", spezial: "D",
	mitarbeiter: "E", steuern: "E", aufgaben: "E", einstellungen: "E",
};
</script>

<template>
	<section v-if="reiter">
		<header class="kopf">
			<span class="symbol"><Symbol :name="reiter.icon" :groesse="28" /></span>
			<h1>{{ reiter.label }}</h1>
		</header>
		<div class="karte erklaerung">
			<p>{{ erklaerung?.text || reiter.hilfe }}</p>
			<ul v-if="erklaerung?.punkte?.length">
				<li v-for="p in erklaerung.punkte" :key="p">{{ p }}</li>
			</ul>
		</div>
		<div class="karte bau">
			<p>
				Diese Seite baue ich gerade neu (Etappe {{ ETAPPE[id] || "C" }}).
				<template v-if="klassisch">Bis dahin findest du alles in der klassischen Ansicht.</template>
			</p>
			<a v-if="klassisch" :href="klassisch" target="_blank" rel="noopener" class="knopf knopf-gold">
				Klassische Ansicht öffnen <ExternalLink :size="16" />
			</a>
		</div>
	</section>
	<section v-else>
		<h1>Diesen Bereich gibt es in deiner Branche nicht.</h1>
		<router-link to="/" class="knopf knopf-gold">Zur Startseite</router-link>
	</section>
</template>

<style scoped>
.kopf {
	display: flex;
	align-items: center;
	gap: 14px;
	margin-bottom: 20px;
}
.kopf h1 {
	margin: 0;
	font-size: 28px;
}
.symbol {
	width: 52px;
	height: 52px;
	border-radius: 14px;
	display: grid;
	place-items: center;
	background: var(--stahl-800);
	color: var(--gold);
}
.erklaerung {
	padding: 20px 24px;
	max-width: 760px;
}
.erklaerung p {
	margin: 0;
}
.erklaerung ul {
	margin: 12px 0 0;
	padding-left: 20px;
	color: var(--text-leise);
}
.bau {
	margin-top: 20px;
	max-width: 760px;
	padding: 18px 24px;
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 16px;
	flex-wrap: wrap;
	border-left: 4px solid var(--gold);
}
.bau p {
	margin: 0;
	color: var(--text-leise);
}
</style>
