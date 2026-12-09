<script setup lang="ts">
// Ein Reiter der Branche: eigene SDT-Seite, wo es sie schon gibt, sonst Erklärung und klassische Ansicht.
import { computed, defineAsyncComponent, h, ref, type Component } from "vue";
import { useRoute } from "vue-router";
import type { BelegArt, EditorArt } from "../belege";
import { ExternalLink, CircleHelp } from "lucide-vue-next";
import Fenster from "../bausteine/Fenster.vue";
import { klassischUrl, slug } from "../klassisch";
import Symbol from "../bausteine/Symbol.vue";
import { sitzung } from "../sitzung";

const BelegListe = defineAsyncComponent(() => import("./belege/BelegListe.vue"));

const props = defineProps<{ id: string; name?: string }>();
const reiter = computed(() => sitzung.daten.reiter?.find((r) => r.id === props.id));
const erklaerung = computed(() => sitzung.daten.erklaerungen?.[props.id]);

const klassisch = computed(() => {
	const r = reiter.value;
	if (!r?.ziel) return null;
	return klassischUrl(r.typ === "Page" ? r.ziel : slug(r.ziel));
});

// Reiter, die schon eine eigene SDT-Seite haben
const SEITEN: Record<string, Component> = {
	kunden: defineAsyncComponent(() => import("./kunden/KundenListe.vue")),
	anfragen: defineAsyncComponent(() => import("./anfragen/AnfragenListe.vue")),
	angebote: () => h(BelegListe, { art: "angebot" }),
	rechnungen: () => h(BelegListe, { art: "rechnung" }),
	auftraege: defineAsyncComponent(() => import("./auftraege/AuftraegeListe.vue")),
};
const KundeAnsicht = defineAsyncComponent(() => import("./kunden/KundeAnsicht.vue"));
const AnfrageAnsicht = defineAsyncComponent(() => import("./anfragen/AnfrageAnsicht.vue"));
const BelegAnsicht = defineAsyncComponent(() => import("./belege/BelegAnsicht.vue"));
const AuftragAnsicht = defineAsyncComponent(() => import("./auftraege/AuftragAnsicht.vue"));
const ProjekteListe = defineAsyncComponent(() => import("./projekte/ProjekteListe.vue"));
const ProjektAnsicht = defineAsyncComponent(() => import("./projekte/ProjektAnsicht.vue"));
const BelegEditor = defineAsyncComponent(() => import("./belege/BelegEditor.vue"));
const BELEGART: Record<string, BelegArt> = { angebote: "angebot", rechnungen: "rechnung" };
const route = useRoute();
// Spezialreiter mit Projekt dahinter (Aufmaß, Baustellen, Anlagen …): eigene SDT-Seite
const istProjekt = computed(() => props.id === "spezial" && reiter.value?.ziel === "Project");
const art = computed(() => BELEGART[props.id]);
const query = (k: string) => (typeof route.query[k] === "string" ? (route.query[k] as string) : undefined);
const hilfe = ref(false);

const ETAPPE: Record<string, string> = {
	kunden: "C", anfragen: "C", angebote: "C", rechnungen: "C",
	auftraege: "D", spezial: "D",
	mitarbeiter: "E", steuern: "E", aufgaben: "E", einstellungen: "E",
};
</script>

<template>
	<section v-if="reiter && id === 'kunden' && name">
		<KundeAnsicht :key="name" :name="name" />
	</section>
	<section v-else-if="reiter && id === 'anfragen' && name">
		<AnfrageAnsicht :key="name" :name="name" />
	</section>
	<section v-else-if="reiter && istProjekt && name">
		<ProjektAnsicht :key="name" :name="name" :label="reiter.label" />
	</section>
	<section v-else-if="reiter && id === 'auftraege' && name === 'neu'">
		<BelegEditor :key="route.fullPath" :art="('auftrag' as EditorArt)" :kunde="query('kunde')" />
	</section>
	<section v-else-if="reiter && id === 'auftraege' && name">
		<AuftragAnsicht :key="name" :name="name" />
	</section>
	<section v-else-if="reiter && art && name === 'neu'">
		<BelegEditor :key="route.fullPath" :art="art" :kunde="query('kunde')" />
	</section>
	<section v-else-if="reiter && art && name && query('aendern')">
		<BelegEditor :key="route.fullPath" :art="art" :name="name" />
	</section>
	<section v-else-if="reiter && art && name">
		<BelegAnsicht :key="name" :art="art" :name="name" />
	</section>
	<section v-else-if="reiter && (SEITEN[id] || istProjekt)">
		<header class="kopf">
			<span class="symbol"><Symbol :name="reiter.icon" :groesse="28" /></span>
			<h1>{{ reiter.label }}</h1>
			<button type="button" class="hilfe-knopf" :title="`Was ist ${reiter.label}?`" @click="hilfe = true">
				<CircleHelp :size="20" /> <span>Erklärung</span>
			</button>
		</header>
		<ProjekteListe v-if="istProjekt" :label="reiter.label" />
		<component :is="SEITEN[id]" v-else :key="id" />
		<Fenster v-if="hilfe" :titel="reiter.label" @zu="hilfe = false">
			<p class="hilfe-text">{{ erklaerung?.text || reiter.hilfe }}</p>
			<ul v-if="erklaerung?.punkte?.length" class="hilfe-punkte">
				<li v-for="p in erklaerung.punkte" :key="p">{{ p }}</li>
			</ul>
		</Fenster>
	</section>
	<section v-else-if="reiter">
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
.hilfe-knopf {
	margin-left: auto;
	display: inline-flex;
	align-items: center;
	gap: 6px;
	background: none;
	border: 1px solid var(--linie);
	border-radius: 999px;
	padding: 7px 14px;
	cursor: pointer;
	color: var(--text-leise);
	font-weight: 600;
}
.hilfe-knopf:hover {
	border-color: var(--gold);
	color: var(--text);
}
.hilfe-text {
	margin: 0;
}
.hilfe-punkte {
	margin: 12px 0 0;
	padding-left: 20px;
	color: var(--text-leise);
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
