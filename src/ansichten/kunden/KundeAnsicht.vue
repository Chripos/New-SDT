<script setup lang="ts">
// Ein Kunde auf einer Seite: Kontakt, Adresse, Geld, Angebote und Rechnungen.
import { computed, onMounted, ref } from "vue";
import { ArrowLeft, Plus, Pencil, Phone, Mail, MapPin, FileText, Receipt, StickyNote } from "lucide-vue-next";
import { holen } from "../../api";
import { datum, euro } from "../../format";
import { useWoerter } from "../../woerter";
import KundeFormular, { type KundeDaten } from "../../bausteine/KundeFormular.vue";
import { useRouter } from "vue-router";
import StatusMarke from "../../bausteine/StatusMarke.vue";

interface Beleg { name: string; datum: string; betrag: number; offen?: number; status: string }
interface Kunde extends KundeDaten {
	name: string;
	darf_aendern: boolean;
	offen: number;
	umsatz_jahr: number;
	rechnungen: Beleg[];
	angebote: Beleg[];
}

const props = defineProps<{ name: string }>();
const w = useWoerter();
const k = ref<Kunde | null>(null);
const fehler = ref("");
const aendern = ref(false);

async function laden() {
	fehler.value = "";
	try {
		k.value = await holen<Kunde>("sdt.kunden.ansehen", { name: props.name });
	} catch (e: any) {
		fehler.value = e?.status === 404 ? "Diesen Eintrag gibt es nicht (mehr)." : e?.message || "Laden hat nicht geklappt.";
	}
}
onMounted(laden);

const kartenLink = computed(() =>
	k.value?.strasse ? `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${k.value.strasse}, ${k.value.plz} ${k.value.ort}`)}` : "",
);
const router = useRouter();
const belegOeffnen = (reiter: "angebote" | "rechnungen", name: string) => router.push(`/r/${reiter}/${encodeURIComponent(name)}`);
const neuerBeleg = (reiter: "angebote" | "rechnungen") => router.push(`/r/${reiter}/neu?kunde=${encodeURIComponent(props.name)}`);
function gespeichert() {
	aendern.value = false;
	laden();
}
</script>

<template>
	<router-link to="/r/kunden" class="zurueck"><ArrowLeft :size="18" /> Alle {{ w.kunden }}</router-link>
	<p v-if="fehler" class="fehlertext" role="alert">{{ fehler }}</p>
	<template v-if="k">
		<header class="kopf">
			<span class="kreis" aria-hidden="true">{{ k.titel.slice(0, 1).toUpperCase() }}</span>
			<div>
				<h1>{{ k.titel }}</h1>
				<p>{{ k.typ === "Firma" ? "Firma" : "Privatperson" }}<template v-if="k.ansprechpartner"> · {{ k.ansprechpartner }}</template></p>
			</div>
			<button v-if="k.darf_aendern" type="button" class="knopf knopf-leise" @click="aendern = true"><Pencil :size="16" /> Ändern</button>
		</header>

		<div class="raster">
			<section class="karte block">
				<h2>Kontakt</h2>
				<a v-if="k.telefon" :href="`tel:${k.telefon}`" class="zeile"><Phone :size="18" /> {{ k.telefon }}</a>
				<a v-if="k.email" :href="`mailto:${k.email}`" class="zeile"><Mail :size="18" /> {{ k.email }}</a>
				<a v-if="k.strasse" :href="kartenLink" target="_blank" rel="noopener" class="zeile" title="Auf der Karte zeigen">
					<MapPin :size="18" /> <span>{{ k.strasse }}<br />{{ k.plz }} {{ k.ort }}</span>
				</a>
				<p v-if="k.steuer_id" class="zeile leise">USt-IdNr. {{ k.steuer_id }}</p>
				<p v-if="k.notiz" class="zeile leise"><StickyNote :size="18" /> {{ k.notiz }}</p>
				<button v-if="!k.telefon && !k.email && !k.strasse && k.darf_aendern" type="button" class="knopf knopf-leise" @click="aendern = true">
					Kontaktdaten ergänzen
				</button>
			</section>
			<section class="karte block geld">
				<h2>Geld</h2>
				<div class="zahl"><span>Noch offen</span><strong :class="{ rot: k.offen > 0 }">{{ euro(k.offen) }}</strong></div>
				<div class="zahl"><span>Umsatz dieses Jahr</span><strong>{{ euro(k.umsatz_jahr) }}</strong></div>
			</section>
		</div>

		<section v-if="w.hat('angebote')" class="karte block">
			<h2>
				<FileText :size="18" /> Angebote
				<button type="button" class="knopf knopf-leise klein" @click="neuerBeleg('angebote')"><Plus :size="15" /> Angebot schreiben</button>
			</h2>
			<table v-if="k.angebote.length">
				<tr v-for="a in k.angebote" :key="a.name" class="klick" tabindex="0" @click="belegOeffnen('angebote', a.name)" @keydown.enter="belegOeffnen('angebote', a.name)">
					<td>{{ a.name }}</td><td>{{ datum(a.datum) }}</td><td class="betrag">{{ euro(a.betrag) }}</td>
					<td class="r"><StatusMarke :status="a.status" /></td>
				</tr>
			</table>
			<p v-else class="leise">Noch keine Angebote.</p>
		</section>
		<section class="karte block">
			<h2>
				<Receipt :size="18" /> Rechnungen
				<button v-if="w.hat('rechnungen')" type="button" class="knopf knopf-leise klein" @click="neuerBeleg('rechnungen')"><Plus :size="15" /> Rechnung schreiben</button>
			</h2>
			<table v-if="k.rechnungen.length">
				<tr v-for="r in k.rechnungen" :key="r.name" class="klick" tabindex="0" @click="belegOeffnen('rechnungen', r.name)" @keydown.enter="belegOeffnen('rechnungen', r.name)">
					<td>{{ r.name }}</td><td>{{ datum(r.datum) }}</td><td class="betrag">{{ euro(r.betrag) }}</td>
					<td class="r"><StatusMarke :status="r.status" /></td>
				</tr>
			</table>
			<p v-else class="leise">Noch keine Rechnungen.</p>
		</section>

		<KundeFormular v-if="aendern" :name="k.name" :start="k" @zu="aendern = false" @gespeichert="gespeichert" />
	</template>
	<p v-else-if="!fehler" class="leer">Einen Moment …</p>
</template>

<style scoped>
.zurueck {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	color: var(--text-leise);
	text-decoration: none;
	font-weight: 600;
	margin-bottom: 16px;
}
.zurueck:hover {
	color: var(--text);
}
.kopf {
	display: flex;
	align-items: center;
	gap: 16px;
	margin-bottom: 20px;
	flex-wrap: wrap;
}
.kopf > div {
	flex: 1;
	min-width: 200px;
}
.kopf h1 {
	margin: 0;
	font-size: 26px;
}
.kopf p {
	margin: 2px 0 0;
	color: var(--text-leise);
}
.kreis {
	width: 56px;
	height: 56px;
	border-radius: 50%;
	display: grid;
	place-items: center;
	background: var(--stahl-800);
	color: var(--gold);
	font-weight: 700;
	font-size: 22px;
}
.raster {
	display: grid;
	grid-template-columns: 2fr 1fr;
	gap: 16px;
	margin-bottom: 16px;
}
.block {
	padding: 18px 22px;
	margin-bottom: 16px;
}
.raster .block {
	margin: 0;
}
h2 {
	display: flex;
	align-items: center;
	gap: 8px;
	margin: 0 0 12px;
	font-size: 16px;
}
.zeile {
	display: flex;
	align-items: flex-start;
	gap: 10px;
	margin: 0 0 10px;
	color: inherit;
	text-decoration: none;
}
a.zeile:hover {
	color: #7a5d1e;
}
.leise {
	color: var(--text-leise);
}
.zahl {
	display: flex;
	justify-content: space-between;
	padding: 8px 0;
	border-bottom: 1px solid var(--linie);
}
.zahl:last-child {
	border-bottom: 0;
}
.rot {
	color: var(--fehler);
}
table {
	width: 100%;
	border-collapse: collapse;
	font-size: 14.5px;
}
td {
	padding: 9px 6px;
	border-bottom: 1px solid var(--linie);
}
tr.klick {
	cursor: pointer;
}
tr.klick:hover td {
	background: #fafaf7;
}
tr:last-child td {
	border-bottom: 0;
}
.betrag {
	text-align: right;
	font-variant-numeric: tabular-nums;
}
.r {
	text-align: right;
}
.klein {
	margin-left: auto;
	padding: 5px 12px;
	font-size: 13.5px;
}
@media (max-width: 760px) {
	.raster {
		grid-template-columns: 1fr;
	}
}
</style>
