<script setup lang="ts">
// Projekte (je nach Branche „Aufmaß“, „Baustellen“, „Anlagen“ …): Liste mit Suche und Filter.
import { onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { Plus, Search, ChevronRight, MapPin, Ruler } from "lucide-vue-next";
import { holen } from "../../api";
import { datum } from "../../format";
import StatusMarke from "../../bausteine/StatusMarke.vue";
import ProjektFormular from "./ProjektFormular.vue";

interface Zeile { name: string; titel: string; kunde: string; kunde_name: string; ort: string; datum: string; zeilen: number; status: string }
const props = defineProps<{ label: string }>();
const router = useRouter();
const FILTER = [
	{ id: "laeuft", text: "Läuft", hilfe: "Noch nicht fertig" },
	{ id: "fertig", text: "Fertig", hilfe: "Abgeschlossen" },
	{ id: "alle", text: "Alle", hilfe: "Alles" },
];
const filter = ref("laeuft");
const suche = ref("");
const projekte = ref<Zeile[]>([]);
const mehr = ref(false);
const laedt = ref(true);
const fehler = ref("");
const neu = ref(false);

let warte: ReturnType<typeof setTimeout> | undefined;
async function laden(anhaengen = false) {
	laedt.value = true;
	fehler.value = "";
	try {
		const r = await holen<{ projekte: Zeile[]; mehr: boolean }>("sdt.projekte.projekte_liste", {
			suche: suche.value, filter: filter.value, start: String(anhaengen ? projekte.value.length : 0),
		});
		projekte.value = anhaengen ? [...projekte.value, ...r.projekte] : r.projekte;
		mehr.value = r.mehr;
	} catch (e: any) {
		fehler.value = e?.message || "Die Liste konnte nicht geladen werden.";
	} finally {
		laedt.value = false;
	}
}
watch(suche, () => {
	clearTimeout(warte);
	warte = setTimeout(() => laden(), 250);
});
watch(filter, () => laden());
onMounted(() => laden());
const oeffnen = (name: string) => router.push(`/r/spezial/${encodeURIComponent(name)}`);
function angelegt(name: string) {
	neu.value = false;
	oeffnen(name);
}
</script>

<template>
	<div class="leiste">
		<label class="suche">
			<Search :size="18" aria-hidden="true" />
			<input v-model="suche" type="search" :placeholder="`${props.label} suchen: Name, Ort …`" :aria-label="`${props.label} suchen`" />
		</label>
		<button type="button" class="knopf knopf-gold" @click="neu = true"><Plus :size="18" /> Neu anlegen</button>
	</div>
	<div class="filter" role="tablist" aria-label="Filter">
		<button v-for="f in FILTER" :key="f.id" type="button" role="tab" :aria-selected="filter === f.id" :class="{ an: filter === f.id }" :title="f.hilfe" @click="filter = f.id">{{ f.text }}</button>
	</div>
	<p v-if="fehler" class="fehlertext" role="alert">{{ fehler }}</p>
	<div class="karte liste">
		<div v-for="p in projekte" :key="p.name" class="zeile" role="button" tabindex="0" @click="oeffnen(p.name)" @keydown.enter="oeffnen(p.name)">
			<span class="haupt">
				<strong>{{ p.titel }}</strong>
				<span class="info">
					<span v-if="p.kunde_name">{{ p.kunde_name }}</span>
					<span v-if="p.ort"><MapPin :size="14" /> {{ p.ort }}</span>
					<span>{{ datum(p.datum) }}</span>
					<span v-if="p.zeilen"><Ruler :size="14" /> {{ p.zeilen }} {{ p.zeilen === 1 ? "Maß" : "Maße" }}</span>
				</span>
			</span>
			<StatusMarke :status="p.status" />
			<ChevronRight :size="18" class="pfeil" aria-hidden="true" />
		</div>
		<div v-if="!laedt && !projekte.length && !fehler" class="leer">
			<p v-if="suche">Nichts gefunden für „{{ suche }}“.</p>
			<p v-else>Hier ist gerade nichts.</p>
			<button v-if="!suche" type="button" class="knopf knopf-gold" @click="neu = true"><Plus :size="18" /> Neu anlegen</button>
		</div>
		<p v-if="laedt" class="leer">Einen Moment …</p>
	</div>
	<button v-if="mehr && !laedt" type="button" class="knopf knopf-leise mehr" @click="laden(true)">Weitere laden</button>
	<ProjektFormular v-if="neu" :ueberschrift="`${label}: neu anlegen`" @zu="neu = false" @gespeichert="angelegt" />
</template>

<style scoped>
.leiste { display: flex; gap: 12px; margin-bottom: 12px; flex-wrap: wrap; }
.suche { flex: 1; min-width: 240px; position: relative; display: flex; align-items: center; }
.suche > svg { position: absolute; left: 13px; color: var(--text-leise); }
.suche input { width: 100%; padding-left: 40px; }
.filter { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
.filter button { border: 1px solid var(--linie); background: var(--karte); border-radius: 999px; padding: 6px 14px; cursor: pointer; font-weight: 600; font-size: 14px; color: var(--text-leise); }
.filter button:hover { border-color: var(--gold); color: var(--text); }
.filter button.an { background: var(--stahl-800); border-color: var(--stahl-800); color: var(--gold); }
.liste { overflow: hidden; }
.zeile { display: flex; align-items: center; gap: 14px; padding: 14px 18px; border-bottom: 1px solid var(--linie); cursor: pointer; }
.zeile:last-of-type { border-bottom: 0; }
.zeile:hover { background: #fafaf7; }
.haupt { flex: 1; min-width: 0; display: grid; gap: 3px; }
.info { display: flex; flex-wrap: wrap; gap: 4px 14px; color: var(--text-leise); font-size: 13.5px; }
.info span { display: inline-flex; align-items: center; gap: 4px; }
.pfeil { flex: none; color: var(--text-leise); }
.mehr { margin-top: 14px; }
</style>
