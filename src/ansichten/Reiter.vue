<script setup lang="ts">
// Ein Reiter der Branche. In Etappe A nur Erklärung und Hinweis, Inhalte folgen ab Etappe C.
import { computed } from "vue";
import Symbol from "../bausteine/Symbol.vue";
import { sitzung } from "../sitzung";

const props = defineProps<{ id: string }>();
const reiter = computed(() => sitzung.daten.reiter?.find((r) => r.id === props.id));
const erklaerung = computed(() => sitzung.daten.erklaerungen?.[props.id]);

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
		<p class="bau">Dieser Bereich wird gerade gebaut (Etappe {{ ETAPPE[id] || "C" }}).</p>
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
	display: inline-block;
	padding: 8px 14px;
	border-radius: 999px;
	background: var(--gold-zart);
	color: #7a5d1e;
	font-weight: 600;
	font-size: 14px;
}
</style>
