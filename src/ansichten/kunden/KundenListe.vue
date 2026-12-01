<script setup lang="ts">
// Alle Kunden: Suche, Liste, „Neu anlegen“. Ein Klick öffnet die Ansicht.
import { onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { Plus, Search, Phone, Mail, MapPin, ChevronRight } from "lucide-vue-next";
import { holen } from "../../api";
import { euro } from "../../format";
import { useWoerter } from "../../woerter";
import KundeFormular from "../../bausteine/KundeFormular.vue";

interface Zeile { name: string; titel: string; typ: string; telefon: string; email: string; ort: string; offen: number }

const w = useWoerter();
const router = useRouter();
const suche = ref("");
const kunden = ref<Zeile[]>([]);
const mehr = ref(false);
const laedt = ref(true);
const fehler = ref("");
const neu = ref(false);

let warte: ReturnType<typeof setTimeout> | undefined;
async function laden(anhaengen = false) {
	laedt.value = true;
	fehler.value = "";
	try {
		const r = await holen<{ kunden: Zeile[]; mehr: boolean }>("sdt.kunden.liste", {
			suche: suche.value,
			start: String(anhaengen ? kunden.value.length : 0),
		});
		kunden.value = anhaengen ? [...kunden.value, ...r.kunden] : r.kunden;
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
onMounted(() => laden());

const oeffnen = (name: string) => router.push(`/r/kunden/${encodeURIComponent(name)}`);
function angelegt(name: string) {
	neu.value = false;
	oeffnen(name);
}
</script>

<template>
	<div class="leiste">
		<label class="suche">
			<Search :size="18" aria-hidden="true" />
			<input v-model="suche" type="search" :placeholder="`${w.kunden} suchen: Name, Telefon, Ort …`" :aria-label="`${w.kunden} suchen`" />
		</label>
		<button type="button" class="knopf knopf-gold" @click="neu = true"><Plus :size="18" /> {{ w.kunde }} anlegen</button>
	</div>

	<p v-if="fehler" class="fehlertext" role="alert">{{ fehler }}</p>

	<div class="karte liste">
		<button v-for="k in kunden" :key="k.name" type="button" class="zeile" @click="oeffnen(k.name)">
			<span class="kreis" aria-hidden="true">{{ k.titel.slice(0, 1).toUpperCase() }}</span>
			<span class="haupt">
				<strong>{{ k.titel }}</strong>
				<span class="info">
					<span class="art">{{ k.typ === "Firma" ? "Firma" : "Privat" }}</span>
					<span v-if="k.ort"><MapPin :size="14" /> {{ k.ort }}</span>
					<span v-if="k.telefon"><Phone :size="14" /> {{ k.telefon }}</span>
					<span v-if="k.email" class="mail"><Mail :size="14" /> {{ k.email }}</span>
				</span>
			</span>
			<span v-if="k.offen > 0" class="offen" title="Noch nicht bezahlt">{{ euro(k.offen) }} offen</span>
			<ChevronRight :size="18" class="pfeil" aria-hidden="true" />
		</button>
		<div v-if="!laedt && !kunden.length && !fehler" class="leer">
			<p v-if="suche">Nichts gefunden für „{{ suche }}“.</p>
			<template v-else>
				<p>Noch keine {{ w.kunden }} angelegt.</p>
				<button type="button" class="knopf knopf-gold" @click="neu = true"><Plus :size="18" /> Ersten {{ w.kunde }} anlegen</button>
			</template>
		</div>
		<p v-if="laedt" class="leer">Einen Moment …</p>
	</div>
	<button v-if="mehr && !laedt" type="button" class="knopf knopf-leise mehr" @click="laden(true)">Weitere laden</button>

	<KundeFormular v-if="neu" @zu="neu = false" @gespeichert="angelegt" />
</template>

<style scoped>
.leiste {
	display: flex;
	gap: 12px;
	margin-bottom: 16px;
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
.liste {
	overflow: hidden;
}
.zeile {
	width: 100%;
	display: flex;
	align-items: center;
	gap: 14px;
	padding: 14px 18px;
	background: none;
	border: 0;
	border-bottom: 1px solid var(--linie);
	text-align: left;
	cursor: pointer;
	color: inherit;
}
.zeile:last-of-type {
	border-bottom: 0;
}
.zeile:hover {
	background: #fafaf7;
}
.kreis {
	flex: none;
	width: 40px;
	height: 40px;
	border-radius: 50%;
	display: grid;
	place-items: center;
	background: var(--stahl-800);
	color: var(--gold);
	font-weight: 700;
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
.info span {
	display: inline-flex;
	align-items: center;
	gap: 4px;
}
.art {
	font-weight: 600;
}
.mail {
	overflow: hidden;
	text-overflow: ellipsis;
}
.offen {
	flex: none;
	font-weight: 700;
	color: #8a5a00;
	font-size: 14px;
}
.pfeil {
	flex: none;
	color: var(--text-leise);
}
.mehr {
	margin-top: 14px;
}
@media (max-width: 600px) {
	.offen {
		display: none;
	}
}
</style>
