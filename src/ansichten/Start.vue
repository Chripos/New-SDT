<script setup lang="ts">
// Startseite (Gerüst). Zahlen wie offene Rechnungen und Umsatz kommen in Etappe C.
import { computed } from "vue";
import Symbol from "../bausteine/Symbol.vue";
import { sitzung } from "../sitzung";

const d = computed(() => sitzung.daten);
const vorname = computed(() => (d.value.benutzer?.name || "").split(" ")[0]);
const kacheln = computed(() => (d.value.reiter || []).filter((r) => r.id !== "start"));
const tageszeit = computed(() => {
	const h = new Date().getHours();
	return h < 11 ? "Guten Morgen" : h < 18 ? "Guten Tag" : "Guten Abend";
});
</script>

<template>
	<header class="gruss">
		<h1>{{ tageszeit }}{{ vorname ? ", " + vorname : "" }}!</h1>
		<p>{{ d.erklaerungen?.start?.text || "Das ist deine Startseite." }}</p>
	</header>
	<div class="kacheln">
		<router-link v-for="r in kacheln" :key="r.id" :to="`/r/${r.id}`" class="kachel karte">
			<span class="symbol"><Symbol :name="r.icon" :groesse="24" /></span>
			<strong>{{ r.label }}</strong>
			<span class="hilfe">{{ r.hilfe }}</span>
		</router-link>
	</div>
</template>

<style scoped>
.gruss h1 {
	margin: 0 0 6px;
	font-size: 28px;
}
.gruss p {
	margin: 0 0 28px;
	color: var(--text-leise);
	max-width: 70ch;
}
.kacheln {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
	gap: 16px;
}
.kachel {
	display: grid;
	gap: 6px;
	align-content: start;
	padding: 20px;
	text-decoration: none;
	transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s;
}
.kachel:hover {
	border-color: var(--gold);
	box-shadow: 0 8px 24px rgba(20, 23, 27, 0.08);
	transform: translateY(-1px);
}
.symbol {
	width: 44px;
	height: 44px;
	border-radius: 12px;
	display: grid;
	place-items: center;
	background: var(--stahl-800);
	color: var(--gold);
	margin-bottom: 6px;
}
.kachel strong {
	font-size: 16px;
}
.hilfe {
	color: var(--text-leise);
	font-size: 14px;
}
</style>
