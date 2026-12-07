<script setup lang="ts">
// Liste der Angebote oder Rechnungen: Filter, Suche, „Neu“. Ein Klick öffnet den Beleg.
import { computed, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { Plus, Search, ChevronRight } from "lucide-vue-next";
import { holen } from "../../api";
import { datum, euro } from "../../format";
import { ART, type BelegArt, type BelegZeile } from "../../belege";
import StatusMarke from "../../bausteine/StatusMarke.vue";

const props = defineProps<{ art: BelegArt }>();
const a = computed(() => ART[props.art]);
const router = useRouter();

const FILTER: Record<BelegArt, { id: string; text: string; hilfe: string }[]> = {
	angebot: [
		{ id: "alle", text: "Alle", hilfe: "Alle Angebote" },
		{ id: "entwurf", text: "Entwürfe", hilfe: "Noch nicht fertig, noch änderbar" },
		{ id: "offen", text: "Verschickt", hilfe: "Fertig, der Kunde hat noch nicht geantwortet" },
		{ id: "angenommen", text: "Angenommen", hilfe: "Zugesagt, Rechnung ist erstellt" },
		{ id: "abgelehnt", text: "Abgelehnt", hilfe: "Abgesagt oder abgelaufen" },
	],
	rechnung: [
		{ id: "alle", text: "Alle", hilfe: "Alle Rechnungen" },
		{ id: "entwurf", text: "Entwürfe", hilfe: "Noch nicht gebucht, noch änderbar" },
		{ id: "offen", text: "Offen", hilfe: "Gebucht, aber noch nicht ganz bezahlt" },
		{ id: "ueberfaellig", text: "Überfällig", hilfe: "Zahlungsziel vorbei, noch Geld offen" },
		{ id: "bezahlt", text: "Bezahlt", hilfe: "Vollständig bezahlt" },
	],
};

const filter = ref("alle");
const suche = ref("");
const belege = ref<BelegZeile[]>([]);
const mehr = ref(false);
const laedt = ref(true);
const fehler = ref("");

let warte: ReturnType<typeof setTimeout> | undefined;
async function laden(anhaengen = false) {
	laedt.value = true;
	fehler.value = "";
	try {
		const r = await holen<{ belege: BelegZeile[]; mehr: boolean }>(a.value.liste, {
			suche: suche.value,
			filter: filter.value,
			start: String(anhaengen ? belege.value.length : 0),
		});
		belege.value = anhaengen ? [...belege.value, ...r.belege] : r.belege;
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

const oeffnen = (name: string) => router.push(`/r/${a.value.reiter}/${encodeURIComponent(name)}`);
const neu = () => router.push(`/r/${a.value.reiter}/neu`);
</script>

<template>
	<div class="leiste">
		<label class="suche">
			<Search :size="18" aria-hidden="true" />
			<input v-model="suche" type="search" :placeholder="`${a.mehrzahl} suchen: Nummer oder Name …`" :aria-label="`${a.mehrzahl} suchen`" />
		</label>
		<button type="button" class="knopf knopf-gold" @click="neu"><Plus :size="18" /> {{ a.einzahl }} schreiben</button>
	</div>
	<div class="filter" role="tablist" aria-label="Filter">
		<button
			v-for="f in FILTER[art]"
			:key="f.id"
			type="button"
			role="tab"
			:aria-selected="filter === f.id"
			:class="{ an: filter === f.id }"
			:title="f.hilfe"
			@click="filter = f.id"
		>
			{{ f.text }}
		</button>
	</div>

	<p v-if="fehler" class="fehlertext" role="alert">{{ fehler }}</p>

	<div class="karte liste">
		<div v-for="b in belege" :key="b.name" class="zeile" role="button" tabindex="0" @click="oeffnen(b.name)" @keydown.enter="oeffnen(b.name)">
			<span class="haupt">
				<strong>{{ b.kunde_name }}</strong>
				<span class="info">
					<span>{{ b.name }}</span>
					<span>{{ datum(b.datum) }}</span>
					<span v-if="b.bis && b.status !== 'Bezahlt'">{{ a.bisText }} {{ datum(b.bis) }}</span>
				</span>
			</span>
			<span class="betrag">
				<strong>{{ euro(b.betrag) }}</strong>
				<small v-if="b.offen && b.offen > 0 && b.offen < b.betrag">{{ euro(b.offen) }} offen</small>
			</span>
			<StatusMarke :status="b.status" />
			<ChevronRight :size="18" class="pfeil" aria-hidden="true" />
		</div>
		<div v-if="!laedt && !belege.length && !fehler" class="leer">
			<p v-if="suche">Nichts gefunden für „{{ suche }}“.</p>
			<template v-else-if="filter !== 'alle'"><p>Hier ist gerade nichts.</p></template>
			<template v-else>
				<p>Noch keine {{ a.mehrzahl }}.</p>
				<button type="button" class="knopf knopf-gold" @click="neu"><Plus :size="18" /> Erstes {{ a.einzahl }} schreiben</button>
			</template>
		</div>
		<p v-if="laedt" class="leer">Einen Moment …</p>
	</div>
	<button v-if="mehr && !laedt" type="button" class="knopf knopf-leise mehr" @click="laden(true)">Weitere laden</button>
</template>

<style scoped>
.leiste {
	display: flex;
	gap: 12px;
	margin-bottom: 12px;
	flex-wrap: wrap;
}
.suche {
	flex: 1;
	min-width: 240px;
	position: relative;
	display: flex;
	align-items: center;
}
.suche svg {
	position: absolute;
	left: 13px;
	color: var(--text-leise);
}
.suche input {
	width: 100%;
	padding-left: 40px;
}
.filter {
	display: flex;
	gap: 8px;
	flex-wrap: wrap;
	margin-bottom: 16px;
}
.filter button {
	border: 1px solid var(--linie);
	background: var(--karte);
	border-radius: 999px;
	padding: 6px 14px;
	cursor: pointer;
	font-weight: 600;
	font-size: 14px;
	color: var(--text-leise);
}
.filter button:hover {
	border-color: var(--gold);
	color: var(--text);
}
.filter button.an {
	background: var(--stahl-800);
	border-color: var(--stahl-800);
	color: var(--gold);
}
.liste {
	overflow: hidden;
}
.zeile {
	display: flex;
	align-items: center;
	gap: 14px;
	padding: 14px 18px;
	border-bottom: 1px solid var(--linie);
	cursor: pointer;
}
.zeile:last-of-type {
	border-bottom: 0;
}
.zeile:hover {
	background: #fafaf7;
}
.haupt {
	flex: 1;
	min-width: 0;
	display: grid;
	gap: 3px;
}
.info {
	display: flex;
	flex-wrap: wrap;
	gap: 4px 14px;
	color: var(--text-leise);
	font-size: 13.5px;
}
.betrag {
	display: grid;
	text-align: right;
	font-variant-numeric: tabular-nums;
}
.betrag small {
	color: #8a5a00;
	font-weight: 600;
}
.pfeil {
	flex: none;
	color: var(--text-leise);
}
.mehr {
	margin-top: 14px;
}
</style>
