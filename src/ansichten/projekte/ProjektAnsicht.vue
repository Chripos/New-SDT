<script setup lang="ts">
// Ein Projekt mit Aufmaß: Maße erfassen (Anzahl × Länge × Breite, Abzüge), Summe je Leistung, Angebot daraus.
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { ArrowLeft, Pencil, Plus, Trash2, FileText, MapPin, Save, Check, RotateCcw, ClipboardList, Receipt, User, Info } from "lucide-vue-next";
import { holen, senden } from "../../api";
import { datum, euro } from "../../format";
import type { Leistung } from "../../belege";
import { useWoerter } from "../../woerter";
import Fenster from "../../bausteine/Fenster.vue";
import StatusMarke from "../../bausteine/StatusMarke.vue";
import ProjektFormular from "./ProjektFormular.vue";

interface AufmassZeile { bezeichnung: string; leistung: string; leistung_name?: string; anzahl: number | null; laenge: number | null; breite: number | null; abzug: boolean; menge?: number; einheit?: string }
interface Summe { leistung: string; name: string; menge: number; einheit: string; aufmass_einheit: string; preis: number; summe: number }
interface Projekt {
	name: string; titel: string; kunde: string; kunde_name: string; adresse: string; eigene_adresse: boolean; notiz: string;
	status: string; datum: string; zeilen: AufmassZeile[]; zusammenfassung: Summe[];
	angebote: { name: string; datum: string; betrag: number; status: string }[];
	auftraege: string[]; rechnungen: { name: string; status: string; betrag: number }[]; darf_aendern: boolean;
}

const props = defineProps<{ name: string; label: string }>();
const w = useWoerter();
const router = useRouter();
const p = ref<Projekt | null>(null);
const zeilen = ref<AufmassZeile[]>([]);
const leistungen = ref<Leistung[]>([]);
const fehler = ref("");
const meldung = ref("");
const laeuft = ref(false);
const geaendert = ref(false);
const formular = ref(false);
const hilfe = ref(false);

async function laden() {
	fehler.value = "";
	try {
		p.value = await holen<Projekt>("sdt.projekte.projekt_ansehen", { name: props.name });
		zeilen.value = p.value.zeilen.map((z) => ({ ...z, leistung: z.leistung_name || "", anzahl: z.anzahl || null, laenge: z.laenge || null, breite: z.breite || null }));
		if (!zeilen.value.length) neueZeile();
		geaendert.value = false;
	} catch (e: any) {
		fehler.value = e?.status === 404 ? "Diesen Eintrag gibt es nicht (mehr)." : e?.message || "Laden hat nicht geklappt.";
	}
}
onMounted(async () => {
	await laden();
	leistungen.value = await holen<Leistung[]>("sdt.belege.leistungen").catch(() => []);
});

function neueZeile() {
	zeilen.value.push({ bezeichnung: "", leistung: "", anzahl: 1, laenge: null, breite: null, abzug: false });
}
function weg(i: number) {
	zeilen.value.splice(i, 1);
	geaendert.value = true;
	if (!zeilen.value.length) neueZeile();
}
// gleiche Regel wie auf dem Server (sdt.projekte.zeile_rechnen)
function rechnen(z: AufmassZeile) {
	const n = Number(z.anzahl) || 1, l = Number(z.laenge) || 0, b = Number(z.breite) || 0;
	let menge = n, einheit = "Stück";
	if (l && b) [menge, einheit] = [n * l * b, "m²"];
	else if (l || b) [menge, einheit] = [n * (l || b), "m"];
	return { menge: Math.round((z.abzug ? -menge : menge) * 1000) / 1000, einheit };
}
const code = (text: string) => leistungen.value.find((l) => l.name.toLowerCase() === text.trim().toLowerCase())?.code || "";
const zahl = (n: number) => n.toLocaleString("de-DE", { maximumFractionDigits: 2 });

const summen = computed(() => {
	const m = new Map<string, Summe>();
	for (const z of zeilen.value) {
		const c = code(z.leistung);
		if (!c) continue;
		const l = leistungen.value.find((x) => x.code === c)!;
		const s = m.get(c) || { leistung: c, name: l.name, menge: 0, einheit: l.einheit, aufmass_einheit: rechnen(z).einheit, preis: l.preis, summe: 0 };
		s.menge += rechnen(z).menge;
		m.set(c, s);
	}
	// wie im Angebot: erst die Menge auf 2 Stellen runden, dann mal Preis
	return [...m.values()].map((s) => {
		const menge = Math.max(0, Math.round(s.menge * 100) / 100);
		return { ...s, menge, summe: Math.round(menge * s.preis * 100) / 100 };
	});
});
const ohneLeistung = computed(() => zeilen.value.filter((z) => (z.bezeichnung || z.laenge) && !code(z.leistung)).length);
const unbekannt = computed(() => zeilen.value.filter((z) => z.leistung.trim() && !code(z.leistung)).length);

async function speichern(): Promise<boolean> {
	meldung.value = "";
	if (unbekannt.value) {
		meldung.value = "Bei einer Zeile steht eine Leistung, die es in deiner Leistungsliste nicht gibt. Bitte aus der Liste wählen oder leer lassen.";
		return false;
	}
	laeuft.value = true;
	try {
		const d = p.value!;
		await senden("sdt.projekte.projekt_speichern", {
			name: d.name,
			daten: {
				titel: d.titel, kunde: d.kunde, adresse: d.eigene_adresse ? d.adresse : "", notiz: d.notiz,
				zeilen: zeilen.value.map((z) => ({ ...z, leistung: code(z.leistung) })),
			},
		});
		await laden();
		return true;
	} catch (e: any) {
		meldung.value = e?.message || "Speichern hat nicht geklappt.";
		return false;
	} finally {
		laeuft.value = false;
	}
}
async function angebot() {
	if (geaendert.value && !(await speichern())) return;
	laeuft.value = true;
	meldung.value = "";
	try {
		const q = await senden<string>("sdt.projekte.angebot_aus_aufmass", { name: props.name });
		router.push(`/r/angebote/${encodeURIComponent(q)}`);
	} catch (e: any) {
		meldung.value = e?.message || "Das hat nicht geklappt.";
	} finally {
		laeuft.value = false;
	}
}
async function status(fertig: boolean) {
	laeuft.value = true;
	try {
		await senden("sdt.projekte.projekt_status", { name: props.name, fertig: fertig ? 1 : 0 });
		await laden();
	} catch (e: any) {
		meldung.value = e?.message || "Das hat nicht geklappt.";
	} finally {
		laeuft.value = false;
	}
}
function grunddatenGespeichert() {
	formular.value = false;
	laden();
}
</script>

<template>
	<router-link to="/r/spezial" class="zurueck"><ArrowLeft :size="18" /> {{ label }}</router-link>
	<p v-if="fehler" class="fehlertext" role="alert">{{ fehler }}</p>
	<template v-if="p">
		<header class="kopf">
			<div>
				<p class="art">{{ label }} · angelegt am {{ datum(p.datum) }}</p>
				<h1>{{ p.titel }}</h1>
				<p class="leise">
					<router-link v-if="p.kunde" :to="`/r/kunden/${encodeURIComponent(p.kunde)}`" class="kunde">{{ p.kunde_name }}</router-link>
					<template v-else>Noch kein {{ w.kunde }} eingetragen</template>
				</p>
			</div>
			<StatusMarke :status="p.status" />
		</header>

		<div class="schritte">
			<button v-if="w.hat('angebote')" type="button" class="knopf knopf-gold" :disabled="laeuft || !summen.length" :title="summen.length ? '' : 'Erst bei den Maßen Leistungen wählen'" @click="angebot">
				<FileText :size="17" /> Angebot aus dem Aufmaß
			</button>
			<button v-if="p.darf_aendern" type="button" class="knopf knopf-leise" @click="formular = true"><Pencil :size="17" /> Name, {{ w.kunde }}, Adresse</button>
			<button v-if="p.status === 'Läuft' && p.darf_aendern" type="button" class="knopf knopf-leise" :disabled="laeuft" @click="status(true)"><Check :size="17" /> Fertig</button>
			<button v-if="p.status === 'Fertig' && p.darf_aendern" type="button" class="knopf knopf-leise" :disabled="laeuft" @click="status(false)"><RotateCcw :size="17" /> Wieder öffnen</button>
		</div>
		<p v-if="meldung" class="fehlertext" role="alert">{{ meldung }}</p>

		<div v-if="p.adresse || p.notiz" class="raster">
			<section v-if="p.adresse" class="karte block">
				<h2><MapPin :size="18" /> Wo?</h2>
				<a :href="`https://www.openstreetmap.org/search?query=${encodeURIComponent(p.adresse.replace(/\n/g, ', '))}`" target="_blank" rel="noopener" class="adresse">{{ p.adresse }}</a>
			</section>
			<section v-if="p.notiz" class="karte block"><h2>Notiz</h2><p class="notiz">{{ p.notiz }}</p></section>
		</div>

		<section class="karte block">
			<h2>
				Maße
				<button type="button" class="frage" title="Wie funktioniert das?" @click="hilfe = true"><Info :size="17" /></button>
			</h2>
			<div class="aufmass" @input="geaendert = true" @change="geaendert = true">
				<div class="kz" aria-hidden="true">
					<span>Was?</span><span>Leistung</span><span class="r">Anzahl</span><span class="r">Länge m</span><span class="r">Breite/Höhe m</span><span>Abzug</span><span class="r">Menge</span><span></span>
				</div>
				<div v-for="(z, i) in zeilen" :key="i" class="az" :class="{ abzug: z.abzug }">
					<input v-model="z.bezeichnung" :aria-label="`Zeile ${i + 1}: Was?`" placeholder="z. B. Dachfläche Süd" :disabled="!p.darf_aendern" />
					<input v-model="z.leistung" list="aufmass-leistungen" :aria-label="`Zeile ${i + 1}: Leistung`" placeholder="Leistung wählen" :class="{ falsch: z.leistung && !code(z.leistung) }" :disabled="!p.darf_aendern" />
					<input v-model.number="z.anzahl" type="number" min="0" step="any" inputmode="decimal" class="r" :aria-label="`Zeile ${i + 1}: Anzahl`" :disabled="!p.darf_aendern" />
					<input v-model.number="z.laenge" type="number" min="0" step="any" inputmode="decimal" class="r" :aria-label="`Zeile ${i + 1}: Länge`" :disabled="!p.darf_aendern" />
					<input v-model.number="z.breite" type="number" min="0" step="any" inputmode="decimal" class="r" :aria-label="`Zeile ${i + 1}: Breite oder Höhe`" :disabled="!p.darf_aendern" />
					<label class="haken" :title="'Fenster, Türen usw. abziehen'"><input v-model="z.abzug" type="checkbox" :disabled="!p.darf_aendern" /> <span>Abzug</span></label>
					<strong class="r menge">{{ zahl(rechnen(z).menge) }} {{ rechnen(z).einheit }}</strong>
					<button v-if="p.darf_aendern" type="button" class="weg" :aria-label="`Zeile ${i + 1} entfernen`" @click="weg(i)"><Trash2 :size="16" /></button>
				</div>
				<datalist id="aufmass-leistungen">
					<option v-for="l in leistungen" :key="l.code" :value="l.name">{{ l.einheit }} · {{ euro(l.preis) }}</option>
				</datalist>
			</div>
			<div v-if="p.darf_aendern" class="fuss">
				<button type="button" class="knopf knopf-leise" @click="neueZeile(); geaendert = true"><Plus :size="17" /> Maß hinzufügen</button>
				<button type="button" class="knopf" :class="geaendert ? 'knopf-gold' : 'knopf-leise'" :disabled="laeuft || !geaendert" @click="speichern">
					<Save :size="17" /> {{ laeuft ? "Speichere …" : geaendert ? "Maße speichern" : "Gespeichert" }}
				</button>
			</div>
		</section>

		<section class="karte block">
			<h2>Zusammen je Leistung</h2>
			<table v-if="summen.length" class="summen">
				<thead><tr><th>Leistung</th><th class="r">Menge</th><th class="r">Preis</th><th class="r">Netto</th></tr></thead>
				<tbody>
					<tr v-for="s in summen" :key="s.leistung">
						<td><strong>{{ s.name }}</strong></td>
						<td class="r">{{ zahl(s.menge) }} {{ s.einheit }}</td>
						<td class="r">{{ euro(s.preis) }}</td>
						<td class="r">{{ euro(s.summe) }}</td>
					</tr>
				</tbody>
				<tfoot><tr><td colspan="3">Zusammen (netto, ohne Umsatzsteuer)</td><td class="r">{{ euro(summen.reduce((a, s) => a + s.summe, 0)) }}</td></tr></tfoot>
			</table>
			<p v-else class="leise">Wähle bei den Maßen eine Leistung, dann erscheint hier die Summe – und daraus das Angebot.</p>
			<p v-if="ohneLeistung" class="leise klein">{{ ohneLeistung }} {{ ohneLeistung === 1 ? "Maß hat" : "Maße haben" }} noch keine Leistung und {{ ohneLeistung === 1 ? "zählt" : "zählen" }} nicht mit.</p>
		</section>

		<section v-if="p.angebote.length || p.auftraege.length || p.rechnungen.length" class="karte block">
			<h2>Gehört zusammen</h2>
			<router-link v-for="q in p.angebote" :key="q.name" :to="`/r/angebote/${encodeURIComponent(q.name)}`" class="verweis">
				<FileText :size="17" /> Angebot {{ q.name }} · {{ euro(q.betrag) }} <StatusMarke :status="q.status" />
			</router-link>
			<template v-if="w.hat('auftraege')">
				<router-link v-for="a in p.auftraege" :key="a" :to="`/r/auftraege/${encodeURIComponent(a)}`" class="verweis"><ClipboardList :size="17" /> {{ w.auftrag }} {{ a }}</router-link>
			</template>
			<router-link v-for="r in p.rechnungen" :key="r.name" :to="`/r/rechnungen/${encodeURIComponent(r.name)}`" class="verweis">
				<Receipt :size="17" /> Rechnung {{ r.name }} · {{ euro(r.betrag) }} <StatusMarke :status="r.status" />
			</router-link>
			<router-link v-if="p.kunde" :to="`/r/kunden/${encodeURIComponent(p.kunde)}`" class="verweis"><User :size="17" /> {{ p.kunde_name }}</router-link>
		</section>

		<ProjektFormular
			v-if="formular"
			:name="p.name"
			:ueberschrift="`${label}: Grunddaten`"
			:start="{ titel: p.titel, kunde: p.kunde, kunde_name: p.kunde_name, adresse: p.eigene_adresse ? p.adresse : '', notiz: p.notiz }"
			@zu="formular = false"
			@gespeichert="grunddatenGespeichert"
		/>
		<Fenster v-if="hilfe" titel="So erfasst du Maße" @zu="hilfe = false">
			<ul class="hilfe">
				<li><strong>Fläche (m²):</strong> Länge und Breite bzw. Höhe eintragen.</li>
				<li><strong>Länge (m):</strong> nur die Länge eintragen, z. B. für Rinnen, Leisten, Kanten.</li>
				<li><strong>Stück:</strong> nur die Anzahl eintragen.</li>
				<li><strong>Anzahl:</strong> wenn das gleiche Maß mehrmals vorkommt, z. B. 2 gleiche Wände.</li>
				<li><strong>Abzug:</strong> für Fenster, Türen oder Aussparungen ankreuzen. Die Menge wird abgezogen.</li>
				<li><strong>Leistung:</strong> sagt, wofür die Menge gilt. Gleiche Leistungen werden zusammengezählt und kommen so ins Angebot.</li>
			</ul>
		</Fenster>
	</template>
	<p v-else-if="!fehler" class="leer">Einen Moment …</p>
</template>

<style scoped>
.zurueck { display: inline-flex; align-items: center; gap: 6px; color: var(--text-leise); text-decoration: none; font-weight: 600; margin-bottom: 14px; }
.kopf { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 16px; }
.kopf .art { margin: 0; font-weight: 600; color: var(--text-leise); }
.kopf h1 { margin: 2px 0; font-size: 26px; }
.kopf :deep(.status) { font-size: 14px; padding: 6px 12px; }
.kunde { text-decoration: none; font-weight: 600; }
.kunde:hover { color: #7a5d1e; }
.leise { color: var(--text-leise); margin: 0; }
.klein { font-size: 13.5px; margin-top: 8px; }
.schritte { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 16px; }
.raster { display: grid; grid-template-columns: 1fr 2fr; gap: 16px; margin-bottom: 16px; }
.block { padding: 18px 22px; }
.raster + .block, .block + .block { margin-bottom: 16px; }
.schritte + .block, .fehlertext + .block { margin-bottom: 16px; }
h2 { display: flex; align-items: center; gap: 8px; margin: 0 0 12px; font-size: 16px; }
.frage { background: none; border: 0; cursor: pointer; color: var(--text-leise); padding: 2px; border-radius: 6px; display: grid; }
.frage:hover { color: var(--text); background: var(--flaeche); }
.adresse { white-space: pre-line; text-decoration: none; }
.adresse:hover { color: #7a5d1e; }
.notiz { margin: 0; white-space: pre-line; }
.kz, .az { display: grid; grid-template-columns: 1.6fr 1.6fr 80px 90px 110px 80px 120px 34px; gap: 8px; align-items: center; }
.kz { font-size: 12.5px; font-weight: 600; color: var(--text-leise); padding: 0 2px 6px; }
.az { padding: 6px 0; border-top: 1px solid var(--linie); }
.az.abzug { background: #fdf6f5; }
.az input:not([type="checkbox"]) { font: inherit; width: 100%; padding: 8px 10px; border: 1px solid var(--linie); border-radius: 8px; background: #fff; color: var(--text); }
.az input:focus { outline: none; border-color: var(--gold); box-shadow: 0 0 0 3px var(--gold-zart); }
.az input.falsch { border-color: var(--fehler); }
.r { text-align: right; }
.haken { display: flex; align-items: center; gap: 6px; font-size: 13.5px; cursor: pointer; }
.haken input { width: 17px; height: 17px; accent-color: var(--fehler); }
.menge { font-variant-numeric: tabular-nums; white-space: nowrap; }
.abzug .menge { color: var(--fehler); }
.weg { background: none; border: 0; cursor: pointer; color: var(--text-leise); padding: 7px; border-radius: 8px; }
.weg:hover { color: var(--fehler); background: #fbe4e2; }
.fuss { display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding-top: 12px; }
.summen { width: 100%; border-collapse: collapse; font-size: 14.5px; }
.summen th { text-align: left; font-size: 12.5px; color: var(--text-leise); padding: 6px; border-bottom: 1px solid var(--linie); }
.summen td { padding: 9px 6px; border-bottom: 1px solid var(--linie); }
.summen th.r, .summen td.r { text-align: right; font-variant-numeric: tabular-nums; }
.summen tfoot td { font-weight: 700; border-bottom: 0; border-top: 2px solid var(--text); }
.verweis { display: flex; align-items: center; gap: 8px; padding: 6px 0; text-decoration: none; font-weight: 600; }
.verweis:hover { color: #7a5d1e; }
.hilfe { margin: 0; padding-left: 20px; display: grid; gap: 8px; }
@media (max-width: 1000px) {
	.kz { display: none; }
	.az { grid-template-columns: 1fr 1fr 1fr; }
	.az > input:nth-child(1), .az > input:nth-child(2) { grid-column: span 3; }
	.raster { grid-template-columns: 1fr; }
}
</style>
