<script setup lang="ts">
// Alle Anfragen: Filter, Suche, „Aufnehmen“. Ein Klick öffnet die Anfrage.
import { onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { Plus, Search, Phone, MapPin, ChevronRight } from "lucide-vue-next";
import { holen } from "../../api";
import { datum } from "../../format";
import { useWoerter } from "../../woerter";
import StatusMarke from "../../bausteine/StatusMarke.vue";
import AnfrageFormular from "./AnfrageFormular.vue";

interface Zeile { name: string; titel: string; person: string; telefon: string; email: string; ort: string; status: string; datum: string; wunsch: string }

const w = useWoerter();
const router = useRouter();
const FILTER = [
	{ id: "offen", text: "Offen", hilfe: "Neu oder in Kontakt, hier ist noch etwas zu tun" },
	{ id: "neu", text: "Neu", hilfe: "Noch nicht gemeldet" },
	{ id: "erledigt", text: "Erledigt", hilfe: "Angebot geschrieben oder schon Kunde" },
	{ id: "abgesagt", text: "Abgesagt", hilfe: "Daraus wird nichts" },
	{ id: "alle", text: "Alle", hilfe: "Alles" },
];
const filter = ref("offen");
const suche = ref("");
const anfragen = ref<Zeile[]>([]);
const mehr = ref(false);
const laedt = ref(true);
const fehler = ref("");
const neu = ref(false);

let warte: ReturnType<typeof setTimeout> | undefined;
async function laden(anhaengen = false) {
	laedt.value = true;
	fehler.value = "";
	try {
		const r = await holen<{ anfragen: Zeile[]; mehr: boolean }>("sdt.belege.anfragen_liste", {
			suche: suche.value,
			filter: filter.value,
			start: String(anhaengen ? anfragen.value.length : 0),
		});
		anfragen.value = anhaengen ? [...anfragen.value, ...r.anfragen] : r.anfragen;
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

const oeffnen = (name: string) => router.push(`/r/anfragen/${encodeURIComponent(name)}`);
function angelegt(name: string) {
	neu.value = false;
	oeffnen(name);
}
</script>

<template>
	<div class="leiste">
		<label class="suche">
			<Search :size="18" aria-hidden="true" />
			<input v-model="suche" type="search" :placeholder="`${w.anfragen} suchen: Name, Telefon, Ort …`" :aria-label="`${w.anfragen} suchen`" />
		</label>
		<button type="button" class="knopf knopf-gold" @click="neu = true"><Plus :size="18" /> {{ w.anfrage }} aufnehmen</button>
	</div>
	<div class="filter" role="tablist" aria-label="Filter">
		<button v-for="f in FILTER" :key="f.id" type="button" role="tab" :aria-selected="filter === f.id" :class="{ an: filter === f.id }" :title="f.hilfe" @click="filter = f.id">
			{{ f.text }}
		</button>
	</div>

	<p v-if="fehler" class="fehlertext" role="alert">{{ fehler }}</p>

	<div class="karte liste">
		<div v-for="a in anfragen" :key="a.name" class="zeile" role="button" tabindex="0" @click="oeffnen(a.name)" @keydown.enter="oeffnen(a.name)">
			<span class="haupt">
				<strong>{{ a.titel }}<span v-if="a.person" class="person"> · {{ a.person }}</span></strong>
				<span v-if="a.wunsch" class="wunsch">{{ a.wunsch }}</span>
				<span class="info">
					<span>{{ datum(a.datum) }}</span>
					<span v-if="a.ort"><MapPin :size="14" /> {{ a.ort }}</span>
					<span v-if="a.telefon"><Phone :size="14" /> {{ a.telefon }}</span>
				</span>
			</span>
			<StatusMarke :status="a.status" />
			<ChevronRight :size="18" class="pfeil" aria-hidden="true" />
		</div>
		<div v-if="!laedt && !anfragen.length && !fehler" class="leer">
			<p v-if="suche">Nichts gefunden für „{{ suche }}“.</p>
			<p v-else-if="filter === 'offen'">Keine offenen {{ w.anfragen }}. Alles erledigt!</p>
			<p v-else>Hier ist gerade nichts.</p>
			<button v-if="!suche" type="button" class="knopf knopf-gold" @click="neu = true"><Plus :size="18" /> {{ w.anfrage }} aufnehmen</button>
		</div>
		<p v-if="laedt" class="leer">Einen Moment …</p>
	</div>
	<button v-if="mehr && !laedt" type="button" class="knopf knopf-leise mehr" @click="laden(true)">Weitere laden</button>

	<AnfrageFormular v-if="neu" @zu="neu = false" @gespeichert="angelegt" />
</template>

<style scoped>
.leiste { display: flex; gap: 12px; margin-bottom: 12px; flex-wrap: wrap; }
.suche { flex: 1; min-width: 240px; position: relative; display: flex; align-items: center; }
.suche svg { position: absolute; left: 13px; color: var(--text-leise); }
.suche input { width: 100%; padding-left: 40px; }
.filter { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
.filter button {
	border: 1px solid var(--linie); background: var(--karte); border-radius: 999px; padding: 6px 14px;
	cursor: pointer; font-weight: 600; font-size: 14px; color: var(--text-leise);
}
.filter button:hover { border-color: var(--gold); color: var(--text); }
.filter button.an { background: var(--stahl-800); border-color: var(--stahl-800); color: var(--gold); }
.liste { overflow: hidden; }
.zeile { display: flex; align-items: center; gap: 14px; padding: 14px 18px; border-bottom: 1px solid var(--linie); cursor: pointer; }
.zeile:last-of-type { border-bottom: 0; }
.zeile:hover { background: #fafaf7; }
.haupt { flex: 1; min-width: 0; display: grid; gap: 3px; }
.person { font-weight: 400; color: var(--text-leise); }
.wunsch { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.info { display: flex; flex-wrap: wrap; gap: 4px 14px; color: var(--text-leise); font-size: 13.5px; }
.info span { display: inline-flex; align-items: center; gap: 4px; }
.pfeil { flex: none; color: var(--text-leise); }
.mehr { margin-top: 14px; }
</style>
