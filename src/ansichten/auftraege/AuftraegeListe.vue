<script setup lang="ts">
// Alle Arbeitsaufträge: was ist zu tun, wo, bis wann, wer. Ein Klick öffnet den Auftrag.
import { onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { Plus, Search, ChevronRight, MapPin, CalendarDays, UserRound } from "lucide-vue-next";
import { holen } from "../../api";
import { datum } from "../../format";
import { useWoerter } from "../../woerter";
import StatusMarke from "../../bausteine/StatusMarke.vue";

interface Zeile { name: string; kunde: string; kunde_name: string; beginn: string; ende: string; ort: string; wer: string[]; betrag: number; status: string }

const w = useWoerter();
const router = useRouter();
const FILTER = [
	{ id: "offen", text: "Zu tun", hilfe: "Noch nicht erledigt, sortiert nach „Fertig bis“" },
	{ id: "erledigt", text: "Erledigt, noch abrechnen", hilfe: "Arbeit fertig, Rechnung fehlt noch" },
	{ id: "abgerechnet", text: "Abgerechnet", hilfe: "Rechnung ist gebucht" },
	{ id: "alle", text: "Alle", hilfe: "Alles" },
];
const filter = ref("offen");
const meine = ref(false);
const suche = ref("");
const auftraege = ref<Zeile[]>([]);
const mehr = ref(false);
const laedt = ref(true);
const fehler = ref("");

let warte: ReturnType<typeof setTimeout> | undefined;
async function laden(anhaengen = false) {
	laedt.value = true;
	fehler.value = "";
	try {
		const r = await holen<{ auftraege: Zeile[]; mehr: boolean }>("sdt.auftraege.auftraege_liste", {
			suche: suche.value,
			filter: filter.value,
			meine: meine.value ? "1" : "0",
			start: String(anhaengen ? auftraege.value.length : 0),
		});
		auftraege.value = anhaengen ? [...auftraege.value, ...r.auftraege] : r.auftraege;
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
watch([filter, meine], () => laden());
onMounted(() => laden());

const oeffnen = (name: string) => router.push(`/r/auftraege/${encodeURIComponent(name)}`);
const neu = () => router.push("/r/auftraege/neu");
const zeitraum = (z: Zeile) => (z.beginn && z.beginn !== z.ende ? `${datum(z.beginn)} – ${datum(z.ende)}` : z.ende ? `bis ${datum(z.ende)}` : "");
</script>

<template>
	<div class="leiste">
		<label class="suche">
			<Search :size="18" aria-hidden="true" />
			<input v-model="suche" type="search" :placeholder="`${w.auftraege} suchen: Nummer oder Name …`" :aria-label="`${w.auftraege} suchen`" />
		</label>
		<button type="button" class="knopf knopf-gold" @click="neu"><Plus :size="18" /> {{ w.auftrag }} anlegen</button>
	</div>
	<div class="filter" role="tablist" aria-label="Filter">
		<button v-for="f in FILTER" :key="f.id" type="button" role="tab" :aria-selected="filter === f.id" :class="{ an: filter === f.id }" :title="f.hilfe" @click="filter = f.id">
			{{ f.text }}
		</button>
		<button type="button" class="meine" :class="{ an: meine }" :aria-pressed="meine" title="Nur Aufträge zeigen, die mir zugewiesen sind" @click="meine = !meine">
			<UserRound :size="15" /> Nur meine
		</button>
	</div>

	<p v-if="fehler" class="fehlertext" role="alert">{{ fehler }}</p>

	<div class="karte liste">
		<div v-for="a in auftraege" :key="a.name" class="zeile" role="button" tabindex="0" @click="oeffnen(a.name)" @keydown.enter="oeffnen(a.name)">
			<span class="haupt">
				<strong>{{ a.kunde_name }}</strong>
				<span class="info">
					<span>{{ a.name }}</span>
					<span v-if="a.ort"><MapPin :size="14" /> {{ a.ort }}</span>
					<span v-if="zeitraum(a)"><CalendarDays :size="14" /> {{ zeitraum(a) }}</span>
				</span>
			</span>
			<span class="wer" :title="a.wer.join(', ') || 'Noch niemand eingeteilt'">
				<span v-for="p in a.wer.slice(0, 3)" :key="p" class="kreis">{{ p.slice(0, 1).toUpperCase() }}</span>
				<span v-if="!a.wer.length" class="niemand">niemand eingeteilt</span>
			</span>
			<StatusMarke :status="a.status" />
			<ChevronRight :size="18" class="pfeil" aria-hidden="true" />
		</div>
		<div v-if="!laedt && !auftraege.length && !fehler" class="leer">
			<p v-if="suche">Nichts gefunden für „{{ suche }}“.</p>
			<p v-else-if="filter === 'offen'">Gerade nichts zu tun.</p>
			<p v-else>Hier ist gerade nichts.</p>
			<p v-if="!suche && filter === 'offen'" class="tipp">Tipp: Sagt ein {{ w.kunde }} bei einem Angebot zu, entsteht der {{ w.auftrag }} dort mit einem Klick.</p>
		</div>
		<p v-if="laedt" class="leer">Einen Moment …</p>
	</div>
	<button v-if="mehr && !laedt" type="button" class="knopf knopf-leise mehr" @click="laden(true)">Weitere laden</button>
</template>

<style scoped>
.leiste { display: flex; gap: 12px; margin-bottom: 12px; flex-wrap: wrap; }
.suche { flex: 1; min-width: 240px; position: relative; display: flex; align-items: center; }
.suche > svg { position: absolute; left: 13px; color: var(--text-leise); }
.suche input { width: 100%; padding-left: 40px; }
.filter { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
.filter button {
	display: inline-flex; align-items: center; gap: 5px;
	border: 1px solid var(--linie); background: var(--karte); border-radius: 999px; padding: 6px 14px;
	cursor: pointer; font-weight: 600; font-size: 14px; color: var(--text-leise);
}
.filter button:hover { border-color: var(--gold); color: var(--text); }
.filter button.an { background: var(--stahl-800); border-color: var(--stahl-800); color: var(--gold); }
.filter .meine { margin-left: auto; }
.liste { overflow: hidden; }
.zeile { display: flex; align-items: center; gap: 14px; padding: 14px 18px; border-bottom: 1px solid var(--linie); cursor: pointer; }
.zeile:last-of-type { border-bottom: 0; }
.zeile:hover { background: #fafaf7; }
.haupt { flex: 1; min-width: 0; display: grid; gap: 3px; }
.info { display: flex; flex-wrap: wrap; gap: 4px 14px; color: var(--text-leise); font-size: 13.5px; }
.info span { display: inline-flex; align-items: center; gap: 4px; }
.wer { display: flex; gap: 3px; align-items: center; }
.kreis { width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; background: var(--stahl-800); color: var(--gold); font-weight: 700; font-size: 12.5px; }
.niemand { font-size: 12.5px; color: var(--text-leise); }
.pfeil { flex: none; color: var(--text-leise); }
.mehr { margin-top: 14px; }
.tipp { font-size: 14px; }
@media (max-width: 600px) { .wer { display: none; } }
</style>
