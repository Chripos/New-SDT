<script setup lang="ts">
// Ein Arbeitsauftrag: wo, wann, wer, was ist zu tun – und die nächsten Schritte.
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import {
	ArrowLeft, CalendarDays, Check, FileDown, FileText, MapPin, Phone, Receipt, RotateCcw, User, Users, ClipboardList,
} from "lucide-vue-next";
import { holen, senden } from "../../api";
import { datum, euro } from "../../format";
import type { Position, Summen } from "../../belege";
import { useWoerter } from "../../woerter";
import Fenster from "../../bausteine/Fenster.vue";
import StatusMarke from "../../bausteine/StatusMarke.vue";

interface Auftrag {
	name: string; kunde: string; kunde_name: string; datum: string; beginn: string; ende: string; notiz: string;
	erledigt: boolean; erledigt_am: string; status: string; telefon: string;
	adresse: { strasse: string; plz: string; ort: string };
	wer: { benutzer: string; name: string }[];
	positionen: Position[]; summen: Summen; pdf: string; angebote: string[];
	rechnungen: { name: string; status: string; betrag: number }[];
	darf_aendern: boolean;
}

const props = defineProps<{ name: string }>();
const w = useWoerter();
const router = useRouter();
const a = ref<Auftrag | null>(null);
const fehler = ref("");
const meldung = ref("");
const laeuft = ref(false);
const planen = ref(false);
const leute = ref<{ benutzer: string; name: string }[]>([]);
const plan = ref({ beginn: "", ende: "", notiz: "", wer: [] as string[] });

async function laden() {
	fehler.value = "";
	try {
		a.value = await holen<Auftrag>("sdt.auftraege.auftrag_ansehen", { name: props.name });
	} catch (e: any) {
		fehler.value = e?.status === 404 ? "Diesen Eintrag gibt es nicht (mehr)." : e?.message || "Laden hat nicht geklappt.";
	}
}
onMounted(laden);

async function tun(methode: string, args: Record<string, unknown>, danach?: (r: any) => void) {
	laeuft.value = true;
	meldung.value = "";
	try {
		const r = await senden<any>(methode, args);
		if (danach) danach(r);
		else await laden();
		return true;
	} catch (e: any) {
		meldung.value = e?.message || "Das hat nicht geklappt.";
		return false;
	} finally {
		laeuft.value = false;
	}
}
const erledigt = (ja: boolean) => tun("sdt.auftraege.auftrag_erledigt", { name: props.name, erledigt: ja ? 1 : 0 });
const rechnung = () =>
	tun("sdt.auftraege.rechnung_aus_auftrag", { name: props.name }, (r: string) => router.push(`/r/rechnungen/${encodeURIComponent(r)}`));

async function planenOeffnen() {
	if (!a.value) return;
	plan.value = { beginn: a.value.beginn, ende: a.value.ende, notiz: a.value.notiz, wer: a.value.wer.map((p) => p.benutzer) };
	meldung.value = "";
	planen.value = true;
	if (!leute.value.length) leute.value = await holen<{ benutzer: string; name: string }[]>("sdt.auftraege.mitarbeiter").catch(() => []);
}
async function planSpeichern() {
	const ok = await tun("sdt.auftraege.auftrag_planen", { name: props.name, daten: plan.value }, (r: Auftrag) => (a.value = r));
	if (ok) planen.value = false;
}

const offen = computed(() => (a.value?.rechnungen || []).filter((r) => r.status !== "Storniert"));
const kartenLink = computed(() => {
	const d = a.value?.adresse;
	return d?.strasse ? `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${d.strasse}, ${d.plz} ${d.ort}`)}` : "";
});
const zusatz = (p: Position) => {
	const t = (p.beschreibung || "").trim();
	return p.name && t.startsWith(p.name) ? t.slice(p.name.length).trim() : t;
};
</script>

<template>
	<router-link to="/r/auftraege" class="zurueck"><ArrowLeft :size="18" /> {{ w.auftraege }}</router-link>
	<p v-if="fehler" class="fehlertext" role="alert">{{ fehler }}</p>
	<template v-if="a">
		<header class="kopf">
			<div>
				<p class="art">{{ w.auftrag }} {{ a.name }}</p>
				<h1><router-link :to="`/r/kunden/${encodeURIComponent(a.kunde)}`" class="kunde" :title="`${w.kunde} ansehen`">{{ a.kunde_name }}</router-link></h1>
				<p v-if="a.erledigt_am" class="leise">Erledigt am {{ datum(a.erledigt_am) }}</p>
			</div>
			<StatusMarke :status="a.status" />
		</header>

		<div class="schritte">
			<button v-if="!a.erledigt && a.status !== 'Abgerechnet'" type="button" class="knopf knopf-gold" :disabled="laeuft" @click="erledigt(true)">
				<Check :size="17" /> Arbeit erledigt
			</button>
			<router-link v-for="r in offen" :key="r.name" :to="`/r/rechnungen/${encodeURIComponent(r.name)}`" class="knopf" :class="a.erledigt ? 'knopf-gold' : 'knopf-leise'">
				<Receipt :size="17" /> Rechnung {{ r.name }} ansehen
			</router-link>
			<button v-if="!offen.length" type="button" class="knopf" :class="a.erledigt ? 'knopf-gold' : 'knopf-leise'" :disabled="laeuft" @click="rechnung">
				<Receipt :size="17" /> Rechnung schreiben
			</button>
			<button v-if="a.darf_aendern && a.status !== 'Abgerechnet'" type="button" class="knopf knopf-leise" @click="planenOeffnen">
				<CalendarDays :size="17" /> Planen
			</button>
			<button v-if="a.erledigt && a.status !== 'Abgerechnet'" type="button" class="knopf knopf-leise" :disabled="laeuft" @click="erledigt(false)">
				<RotateCcw :size="17" /> Doch noch nicht fertig
			</button>
			<a :href="a.pdf" target="_blank" rel="noopener" class="knopf knopf-leise"><FileDown :size="17" /> Auftragsbestätigung (PDF)</a>
		</div>
		<p v-if="meldung && !planen" class="fehlertext" role="alert">{{ meldung }}</p>

		<div class="raster">
			<section class="karte block">
				<h2><ClipboardList :size="18" /> Was ist zu tun?</h2>
				<p v-if="a.notiz" class="notiz">{{ a.notiz }}</p>
				<p v-else class="leise">Noch keine Hinweise. <button v-if="a.darf_aendern" type="button" class="link" @click="planenOeffnen">Jetzt eintragen</button></p>
			</section>
			<section class="karte block">
				<h2><MapPin :size="18" /> Wo?</h2>
				<a v-if="a.adresse.strasse" :href="kartenLink" target="_blank" rel="noopener" class="zeile" title="Auf der Karte zeigen">
					<span>{{ a.adresse.strasse }}<br />{{ a.adresse.plz }} {{ a.adresse.ort }}</span>
				</a>
				<p v-else-if="a.adresse.ort" class="zeile">{{ a.adresse.ort }}</p>
				<p v-else class="leise">Keine Adresse hinterlegt.</p>
				<a v-if="a.telefon" :href="`tel:${a.telefon}`" class="zeile"><Phone :size="17" /> {{ a.telefon }}</a>
			</section>
			<section class="karte block">
				<h2><CalendarDays :size="18" /> Wann?</h2>
				<p class="zeile"><span class="leise">Beginn</span> <strong>{{ a.beginn ? datum(a.beginn) : "offen" }}</strong></p>
				<p class="zeile"><span class="leise">Fertig bis</span> <strong>{{ a.ende ? datum(a.ende) : "offen" }}</strong></p>
			</section>
			<section class="karte block">
				<h2><Users :size="18" /> Wer?</h2>
				<p v-for="p in a.wer" :key="p.benutzer" class="zeile"><span class="kreis">{{ p.name.slice(0, 1).toUpperCase() }}</span> {{ p.name }}</p>
				<p v-if="!a.wer.length" class="leise">Noch niemand eingeteilt. <button v-if="a.darf_aendern" type="button" class="link" @click="planenOeffnen">Einteilen</button></p>
			</section>
		</div>

		<section class="karte block">
			<h2>Leistungen</h2>
			<table class="positionen">
				<thead><tr><th>Leistung</th><th class="r">Menge</th><th class="r">Preis</th><th class="r">Summe</th></tr></thead>
				<tbody>
					<tr v-for="(p, i) in a.positionen" :key="i">
						<td><strong>{{ p.name }}</strong><div v-if="zusatz(p)" class="text">{{ zusatz(p) }}</div></td>
						<td class="r">{{ p.menge.toLocaleString("de-DE") }} {{ p.einheit }}</td>
						<td class="r">{{ euro(p.preis) }}</td>
						<td class="r">{{ euro(p.summe) }}</td>
					</tr>
				</tbody>
			</table>
			<div class="summen">
				<div><span>Netto</span><span>{{ euro(a.summen.netto) }}</span></div>
				<div v-for="s in a.summen.steuern" :key="s.text"><span>{{ s.text }}</span><span>{{ euro(s.betrag) }}</span></div>
				<div class="gesamt"><span>Gesamt</span><span>{{ euro(a.summen.brutto) }}</span></div>
			</div>
		</section>

		<section v-if="a.angebote.length || a.rechnungen.length" class="karte block">
			<h2>Gehört zusammen</h2>
			<router-link v-for="q in a.angebote" :key="q" :to="`/r/angebote/${encodeURIComponent(q)}`" class="verweis"><FileText :size="17" /> Angebot {{ q }}</router-link>
			<router-link v-for="r in a.rechnungen" :key="r.name" :to="`/r/rechnungen/${encodeURIComponent(r.name)}`" class="verweis">
				<Receipt :size="17" /> Rechnung {{ r.name }} <StatusMarke :status="r.status" />
			</router-link>
			<router-link :to="`/r/kunden/${encodeURIComponent(a.kunde)}`" class="verweis"><User :size="17" /> {{ a.kunde_name }}</router-link>
		</section>

		<Fenster v-if="planen" :titel="`${w.auftrag} planen`" @zu="planen = false">
			<form id="planen" class="plan" @submit.prevent="planSpeichern">
				<div class="zwei">
					<label class="feld">Beginn <input v-model="plan.beginn" type="date" /></label>
					<label class="feld">Fertig bis <input v-model="plan.ende" type="date" :min="plan.beginn" /></label>
				</div>
				<div class="feld">
					Wer macht es?
					<small>Die Eingeteilten sehen den Auftrag unter „Nur meine“.</small>
					<label v-for="p in leute" :key="p.benutzer" class="person">
						<input v-model="plan.wer" type="checkbox" :value="p.benutzer" /> {{ p.name }}
					</label>
					<p v-if="!leute.length" class="leise">Noch keine Mitarbeiter mit Zugang angelegt.</p>
				</div>
				<label class="feld">Was ist zu tun? <small>z. B. Zugang, Material, Besonderheiten</small>
					<textarea v-model="plan.notiz" rows="4"></textarea>
				</label>
				<p v-if="meldung" class="fehlertext" role="alert">{{ meldung }}</p>
			</form>
			<template #fuss>
				<button type="button" class="knopf knopf-leise" @click="planen = false">Abbrechen</button>
				<button type="submit" form="planen" class="knopf knopf-gold" :disabled="laeuft">{{ laeuft ? "Speichere …" : "Speichern" }}</button>
			</template>
		</Fenster>
	</template>
	<p v-else-if="!fehler" class="leer">Einen Moment …</p>
</template>

<style scoped>
.zurueck { display: inline-flex; align-items: center; gap: 6px; color: var(--text-leise); text-decoration: none; font-weight: 600; margin-bottom: 14px; }
.kopf { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 16px; }
.kopf .art { margin: 0; font-weight: 600; color: var(--text-leise); }
.kopf h1 { margin: 2px 0; font-size: 26px; }
.kunde { text-decoration: none; }
.kunde:hover { color: #7a5d1e; }
.kopf :deep(.status) { font-size: 14px; padding: 6px 12px; }
.leise { color: var(--text-leise); margin: 0; }
.schritte { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 16px; }
.raster { display: grid; grid-template-columns: 2fr 1.3fr 1fr 1fr; gap: 16px; margin-bottom: 16px; }
.block { padding: 18px 22px; }
.raster + .block, .block + .block { margin-bottom: 16px; }
h2 { display: flex; align-items: center; gap: 8px; margin: 0 0 10px; font-size: 16px; }
.notiz { margin: 0; white-space: pre-line; }
.zeile { display: flex; align-items: center; gap: 8px; margin: 0 0 8px; color: inherit; text-decoration: none; }
a.zeile:hover { color: #7a5d1e; }
.zeile .leise { min-width: 72px; }
.kreis { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; background: var(--stahl-800); color: var(--gold); font-weight: 700; font-size: 12px; }
.link { background: none; border: 0; padding: 0; color: #7a5d1e; font-weight: 600; cursor: pointer; text-decoration: underline; }
.positionen { width: 100%; border-collapse: collapse; font-size: 14.5px; }
th { text-align: left; font-size: 12.5px; color: var(--text-leise); padding: 6px; border-bottom: 1px solid var(--linie); }
td { padding: 10px 6px; border-bottom: 1px solid var(--linie); vertical-align: top; }
.r { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
.text { color: var(--text-leise); font-size: 13.5px; white-space: pre-line; }
.summen { margin: 12px 0 0 auto; max-width: 340px; display: grid; gap: 4px; font-variant-numeric: tabular-nums; }
.summen div { display: flex; justify-content: space-between; gap: 16px; }
.gesamt { border-top: 2px solid var(--text); padding-top: 6px; font-weight: 700; font-size: 17px; }
.verweis { display: flex; align-items: center; gap: 8px; padding: 6px 0; text-decoration: none; font-weight: 600; }
.verweis:hover { color: #7a5d1e; }
.plan { display: grid; gap: 14px; }
.zwei { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.person { display: flex; align-items: center; gap: 8px; font-weight: 400; padding: 6px 0; cursor: pointer; }
.person input { width: 18px; height: 18px; accent-color: var(--gold); }
@media (max-width: 1100px) { .raster { grid-template-columns: 1fr 1fr; } }
@media (max-width: 640px) { .raster { grid-template-columns: 1fr; } }
</style>
