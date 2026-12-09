<script setup lang="ts">
// Positionen eines Angebots oder einer Rechnung: Leistung aus der Liste wählen oder frei schreiben.
import { computed, onMounted, ref } from "vue";
import { Plus, Trash2 } from "lucide-vue-next";
import { holen } from "../api";
import { euro } from "../format";
import type { Leistung } from "../belege";

export interface Zeile {
	leistung: string;
	titel: string;
	beschreibung: string;
	menge: number;
	einheit: string;
	preis: number;
}

const zeilen = defineModel<Zeile[]>({ required: true });
const leistungen = ref<Leistung[]>([]);
const listeId = `leistungen-${Math.random().toString(36).slice(2, 8)}`;

onMounted(async () => {
	leistungen.value = await holen<Leistung[]>("sdt.belege.leistungen").catch(() => []);
});

function neueZeile() {
	zeilen.value.push({ leistung: "", titel: "", beschreibung: "", menge: 1, einheit: "", preis: 0 });
}
function weg(i: number) {
	zeilen.value.splice(i, 1);
	if (!zeilen.value.length) neueZeile();
}
// Passt der Text zu einer Leistung aus der Liste, kommen Einheit und Preis von dort.
function titelGeaendert(z: Zeile) {
	const l = leistungen.value.find((x) => x.name.toLowerCase() === z.titel.trim().toLowerCase());
	if (l) {
		const warListenpreis = !z.preis || leistungen.value.some((x) => x.code === z.leistung && x.preis === z.preis);
		z.leistung = l.code;
		z.titel = l.name;
		z.einheit = l.einheit;
		if (warListenpreis) z.preis = l.preis;
	} else {
		z.leistung = "";
		z.einheit = "";
	}
}
const summe = (z: Zeile) => Math.round((Number(z.menge) || 0) * (Number(z.preis) || 0) * 100) / 100;
const netto = computed(() => zeilen.value.reduce((s, z) => s + summe(z), 0));
defineExpose({ netto });
</script>

<template>
	<div class="positionen">
		<div class="kopfzeile" aria-hidden="true">
			<span>Leistung</span><span>Menge</span><span>Preis je Einheit</span><span class="r">Summe</span><span></span>
		</div>
		<div v-for="(z, i) in zeilen" :key="i" class="zeile">
			<div class="links">
				<input
					v-model="z.titel"
					:list="listeId"
					class="titel"
					:aria-label="`Position ${i + 1}: Leistung`"
					placeholder="Leistung wählen oder frei schreiben"
					@change="titelGeaendert(z)"
				/>
				<textarea v-model="z.beschreibung" rows="1" class="text" :aria-label="`Position ${i + 1}: Beschreibung`" placeholder="Beschreibung (freiwillig)"></textarea>
				<small v-if="!z.leistung && z.titel" class="frei">Freie Position (nicht aus deiner Leistungsliste)</small>
			</div>
			<label class="menge">
				<input v-model.number="z.menge" type="number" min="0" step="any" inputmode="decimal" :aria-label="`Position ${i + 1}: Menge`" />
				<span>{{ z.einheit || "Stück" }}</span>
			</label>
			<label class="preis">
				<input v-model.number="z.preis" type="number" min="0" step="0.01" inputmode="decimal" :aria-label="`Position ${i + 1}: Preis`" />
				<span>€</span>
			</label>
			<strong class="r summe">{{ euro(summe(z)) }}</strong>
			<button type="button" class="weg" :aria-label="`Position ${i + 1} entfernen`" title="Position entfernen" @click="weg(i)"><Trash2 :size="17" /></button>
		</div>
		<datalist :id="listeId">
			<option v-for="l in leistungen" :key="l.code" :value="l.name">{{ l.einheit }} · {{ euro(l.preis) }}</option>
		</datalist>
		<div class="fuss">
			<button type="button" class="knopf knopf-leise" @click="neueZeile"><Plus :size="17" /> Position hinzufügen</button>
			<span>Zwischensumme (netto) <strong>{{ euro(netto) }}</strong></span>
		</div>
	</div>
</template>

<style scoped>
.positionen {
	display: grid;
	gap: 8px;
}
.kopfzeile,
.zeile {
	display: grid;
	grid-template-columns: 1fr 130px 130px 110px 36px;
	gap: 10px;
	align-items: start;
}
.kopfzeile {
	font-size: 12.5px;
	font-weight: 600;
	color: var(--text-leise);
	padding: 0 2px;
}
.zeile {
	padding: 10px 0;
	border-bottom: 1px solid var(--linie);
}
input,
textarea {
	font: inherit;
	width: 100%;
	padding: 9px 11px;
	border: 1px solid var(--linie);
	border-radius: 9px;
	background: #fff;
	color: var(--text);
}
input:focus,
textarea:focus {
	outline: none;
	border-color: var(--gold);
	box-shadow: 0 0 0 3px var(--gold-zart);
}
.links {
	display: grid;
	gap: 6px;
}
.titel {
	font-weight: 600;
}
.text {
	resize: vertical;
	font-size: 14px;
	min-height: 38px;
}
.frei {
	color: var(--text-leise);
	font-size: 12px;
}
.menge,
.preis {
	display: flex;
	align-items: center;
	gap: 6px;
	font-size: 13px;
	color: var(--text-leise);
}
.menge input,
.preis input {
	text-align: right;
}
.r {
	text-align: right;
}
.summe {
	padding-top: 9px;
	font-variant-numeric: tabular-nums;
}
.weg {
	background: none;
	border: 0;
	cursor: pointer;
	color: var(--text-leise);
	padding: 9px 6px;
	border-radius: 8px;
}
.weg:hover {
	color: var(--fehler);
	background: #fbe4e2;
}
.fuss {
	display: flex;
	justify-content: space-between;
	align-items: center;
	gap: 12px;
	flex-wrap: wrap;
	padding-top: 6px;
}
@media (max-width: 760px) {
	.kopfzeile {
		display: none;
	}
	.zeile {
		grid-template-columns: 1fr 1fr;
	}
	.links {
		grid-column: 1 / -1;
	}
	.summe {
		grid-column: 1;
		text-align: left;
	}
}
</style>
