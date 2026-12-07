<script setup lang="ts">
// Ein Angebot oder eine Rechnung ansehen, mit den passenden nächsten Schritten.
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import {
	ArrowLeft, ClipboardList, Pencil, Check, FileDown, Trash2, Receipt, XCircle, Wallet, ShieldCheck, ShieldAlert, FileCode, FileText, User,
} from "lucide-vue-next";
import { holen, senden } from "../../api";
import { datum, euro } from "../../format";
import { ART, heute, type Beleg, type BelegArt } from "../../belege";
import { useWoerter } from "../../woerter";
import Fenster from "../../bausteine/Fenster.vue";
import StatusMarke from "../../bausteine/StatusMarke.vue";

const props = defineProps<{ art: BelegArt; name: string }>();
const a = computed(() => ART[props.art]);
const w = useWoerter();
const router = useRouter();

const b = ref<Beleg | null>(null);
const fehler = ref("");
const meldung = ref("");
const laeuft = ref(false);
const fenster = ref<"" | "fertig" | "buchen" | "loeschen" | "ablehnen" | "zahlung">("");
const grund = ref("");
const zahlung = ref({ betrag: 0, datum: heute(), art: "Überweisung" });

async function laden() {
	fehler.value = "";
	try {
		b.value = await holen<Beleg>(a.value.ansehen, { name: props.name });
	} catch (e: any) {
		fehler.value = e?.status === 404 ? `${a.value.dieses} gibt es nicht (mehr).` : e?.message || "Laden hat nicht geklappt.";
	}
}
onMounted(laden);

async function tun(methode: string, args: Record<string, unknown>, danach?: (r: any) => void) {
	laeuft.value = true;
	meldung.value = "";
	try {
		const r = await senden<any>(methode, args);
		fenster.value = "";
		if (danach) danach(r);
		else await laden();
	} catch (e: any) {
		meldung.value = e?.message || "Das hat nicht geklappt.";
	} finally {
		laeuft.value = false;
	}
}

const fertigstellen = () => tun("sdt.belege.angebot_fertig", { name: props.name });
const buchen = () => tun("sdt.belege.rechnung_buchen", { name: props.name });
const ablehnen = () => tun("sdt.belege.angebot_abgelehnt", { name: props.name, grund: grund.value });
const loeschen = () =>
	tun("sdt.belege.entwurf_loeschen", { art: props.art, name: props.name }, () => router.replace(`/r/${a.value.reiter}`));
const auftragMachen = () =>
	tun("sdt.auftraege.auftrag_aus_angebot", { name: props.name }, (r: string) => router.push(`/r/auftraege/${encodeURIComponent(r)}`));
const rechnungMachen = () =>
	tun("sdt.belege.rechnung_aus_angebot", { name: props.name }, (r: string) => router.push(`/r/rechnungen/${encodeURIComponent(r)}`));
const zahlen = () =>
	tun("sdt.belege.zahlung_erfassen", { name: props.name, betrag: zahlung.value.betrag, datum: zahlung.value.datum, art: zahlung.value.art });

function zahlungOeffnen() {
	zahlung.value = { betrag: b.value?.offen || 0, datum: heute(), art: "Überweisung" };
	meldung.value = "";
	fenster.value = "zahlung";
}
function oeffnenFenster(f: typeof fenster.value) {
	meldung.value = "";
	fenster.value = f;
}
const aendern = () => router.push(`/r/${a.value.reiter}/${encodeURIComponent(props.name)}?aendern=1`);
const kundeLink = computed(() => (b.value ? `/r/kunden/${encodeURIComponent(b.value.kunde)}` : ""));
const istAngebot = computed(() => props.art === "angebot");
const angebotOffen = computed(() => istAngebot.value && b.value && !b.value.entwurf && !b.value.rechnungen?.length && !b.value.auftraege?.length);
const mitAuftrag = computed(() => w.value.hat("auftraege"));
// Beschreibung ohne Wiederholung des Titels (bei freien Positionen steht er als erste Zeile drin)
const zusatz = (p: { name?: string; beschreibung: string }) => {
	const t = (p.beschreibung || "").trim();
	if (!p.name || !t.startsWith(p.name)) return t;
	return t.slice(p.name.length).trim();
};
const eRechnungFehlt = computed(() => b.value?.e_rechnung && !b.value.e_rechnung.gueltig);
</script>

<template>
	<router-link :to="`/r/${a.reiter}`" class="zurueck"><ArrowLeft :size="18" /> Alle {{ a.mehrzahl }}</router-link>
	<p v-if="fehler" class="fehlertext" role="alert">{{ fehler }}</p>
	<template v-if="b">
		<header class="kopf">
			<div>
				<p class="art">{{ a.einzahl }} {{ b.name }}</p>
				<h1>
					<router-link :to="kundeLink" class="kunde" :title="`${w.kunde} ansehen`">{{ b.kunde_name }}</router-link>
				</h1>
				<p class="leise">
					{{ datum(b.datum) }}<template v-if="b.bis"> · {{ a.bisText }} {{ datum(b.bis) }}</template>
				</p>
			</div>
			<StatusMarke :status="b.status" />
		</header>

		<!-- Nächste Schritte -->
		<div class="schritte">
			<template v-if="b.entwurf && b.darf_aendern">
				<button type="button" class="knopf knopf-leise" @click="aendern"><Pencil :size="17" /> Ändern</button>
				<button v-if="istAngebot" type="button" class="knopf knopf-gold" @click="oeffnenFenster('fertig')"><Check :size="17" /> Fertigstellen</button>
				<button v-else type="button" class="knopf knopf-gold" @click="oeffnenFenster('buchen')"><Check :size="17" /> Rechnung buchen</button>
			</template>
			<template v-if="angebotOffen && mitAuftrag">
				<button type="button" class="knopf knopf-gold" :disabled="laeuft" @click="auftragMachen">
					<ClipboardList :size="17" /> {{ b.status === "Verschickt" ? `Zusage: ${w.auftrag} anlegen` : `Trotzdem ${w.auftrag} anlegen` }}
				</button>
				<button type="button" class="knopf knopf-leise" :disabled="laeuft" title="Für kleine Arbeiten: ohne Auftrag direkt abrechnen" @click="rechnungMachen">
					<Receipt :size="17" /> Gleich Rechnung schreiben
				</button>
			</template>
			<template v-if="angebotOffen">
				<button v-if="!mitAuftrag" type="button" class="knopf knopf-gold" :disabled="laeuft" @click="rechnungMachen">
					<Receipt :size="17" /> {{ b.status === "Verschickt" ? `${w.kunde} hat zugesagt: Rechnung erstellen` : "Trotzdem Rechnung erstellen" }}
				</button>
				<button v-if="b.status === 'Verschickt'" type="button" class="knopf knopf-leise" @click="oeffnenFenster('ablehnen')">
					<XCircle :size="17" /> {{ w.kunde }} hat abgesagt
				</button>
			</template>
			<button v-if="!b.entwurf && !istAngebot && (b.offen || 0) > 0" type="button" class="knopf knopf-gold" @click="zahlungOeffnen">
				<Wallet :size="17" /> Zahlung erfassen
			</button>
			<a :href="b.pdf" target="_blank" rel="noopener" class="knopf knopf-leise">
				<FileDown :size="17" /> {{ b.entwurf ? "PDF-Vorschau" : "PDF" }}
			</a>
			<button v-if="b.entwurf && b.darf_aendern" type="button" class="knopf knopf-leise weg" @click="oeffnenFenster('loeschen')">
				<Trash2 :size="17" /> Entwurf löschen
			</button>
		</div>
		<p v-if="meldung && !fenster" class="fehlertext" role="alert">{{ meldung }}</p>

		<!-- E-Rechnung -->
		<section v-if="b.e_rechnung" class="karte block erechnung" :class="{ gut: b.e_rechnung.gueltig, schlecht: eRechnungFehlt && !b.entwurf }">
			<h2>
				<ShieldCheck v-if="b.e_rechnung.gueltig" :size="19" />
				<ShieldAlert v-else :size="19" />
				E-Rechnung ({{ b.e_rechnung.art }})
			</h2>
			<p v-if="b.e_rechnung.gueltig" class="leise">Geprüft und gültig. Die E-Rechnung geht zusammen mit der PDF raus.</p>
			<p v-else-if="b.entwurf" class="leise">Wird beim Buchen geprüft. Fehlt etwas, sagt SDT dir genau was – gebucht wird erst, wenn alles stimmt.</p>
			<ul v-if="b.e_rechnung.fehler.length" class="fehlerliste">
				<li v-for="f in b.e_rechnung.fehler" :key="f">{{ f }}</li>
			</ul>
			<a v-if="b.e_rechnung.xml" :href="b.e_rechnung.xml" target="_blank" rel="noopener" class="knopf knopf-leise"><FileCode :size="17" /> E-Rechnung (XML) herunterladen</a>
		</section>

		<!-- Positionen -->
		<section class="karte block">
			<table class="positionen">
				<thead>
					<tr><th>Leistung</th><th class="r">Menge</th><th class="r">Preis</th><th class="r">Summe</th></tr>
				</thead>
				<tbody>
					<tr v-for="(p, i) in b.positionen" :key="i">
						<td>
							<strong>{{ p.name }}</strong>
							<div v-if="zusatz(p)" class="text">{{ zusatz(p) }}</div>
						</td>
						<td class="r">{{ p.menge.toLocaleString("de-DE") }} {{ p.einheit }}</td>
						<td class="r">{{ euro(p.preis) }}</td>
						<td class="r">{{ euro(p.summe) }}</td>
					</tr>
				</tbody>
			</table>
			<div class="summen">
				<div><span>Netto</span><span>{{ euro(b.summen.netto) }}</span></div>
				<div v-for="s in b.summen.steuern" :key="s.text"><span>{{ s.text }}</span><span>{{ euro(s.betrag) }}</span></div>
				<div v-if="b.summen.kleinunternehmer" class="leise klein"><span>Keine Umsatzsteuer (Kleinunternehmer, § 19 UStG)</span></div>
				<div class="gesamt"><span>Gesamt</span><span>{{ euro(b.summen.brutto) }}</span></div>
				<div v-if="!b.entwurf && !istAngebot && b.offen !== undefined" class="offen" :class="{ null: !b.offen }">
					<span>Noch offen</span><span>{{ euro(b.offen) }}</span>
				</div>
			</div>
			<p v-if="b.notiz" class="notiz">{{ b.notiz }}</p>
		</section>

		<!-- Zahlungen und Verknüpfungen -->
		<section v-if="b.zahlungen?.length" class="karte block">
			<h2><Wallet :size="18" /> Zahlungen</h2>
			<div v-for="z in b.zahlungen" :key="z.name" class="zahlzeile">
				<span>{{ datum(z.datum) }}</span><span>{{ z.art }}</span><strong>{{ euro(z.betrag) }}</strong>
			</div>
		</section>
		<section v-if="b.rechnungen?.length || b.auftraege?.length || (b.angebote?.length && w.hat('angebote'))" class="karte block">
			<h2>Gehört zusammen</h2>
			<router-link v-for="r in b.rechnungen || []" :key="r" :to="`/r/rechnungen/${encodeURIComponent(r)}`" class="verweis">
				<Receipt :size="17" /> Rechnung {{ r }}
			</router-link>
			<template v-if="mitAuftrag">
				<router-link v-for="x in b.auftraege || []" :key="x" :to="`/r/auftraege/${encodeURIComponent(x)}`" class="verweis">
					<ClipboardList :size="17" /> {{ w.auftrag }} {{ x }}
				</router-link>
			</template>
			<template v-if="w.hat('angebote')">
				<router-link v-for="q in b.angebote || []" :key="q" :to="`/r/angebote/${encodeURIComponent(q)}`" class="verweis">
					<FileText :size="17" /> Angebot {{ q }}
				</router-link>
			</template>
			<router-link :to="kundeLink" class="verweis"><User :size="17" /> {{ b.kunde_name }}</router-link>
		</section>

		<!-- Fenster -->
		<Fenster v-if="fenster === 'fertig'" titel="Angebot fertigstellen?" @zu="fenster = ''">
			<p>Danach lässt sich das Angebot nicht mehr ändern. Du kannst es danach als PDF verschicken.</p>
			<p v-if="meldung" class="fehlertext" role="alert">{{ meldung }}</p>
			<template #fuss>
				<button type="button" class="knopf knopf-leise" @click="fenster = ''">Abbrechen</button>
				<button type="button" class="knopf knopf-gold" :disabled="laeuft" @click="fertigstellen">Fertigstellen</button>
			</template>
		</Fenster>
		<Fenster v-if="fenster === 'buchen'" titel="Rechnung buchen?" @zu="fenster = ''">
			<p>
				Eine gebuchte Rechnung ist endgültig: Sie bekommt ihre feste Nummer und darf nach dem Gesetz (GoBD) nicht mehr geändert werden.
				Bitte prüfe vorher Positionen und Beträge.
			</p>
			<p v-if="b.e_rechnung" class="leise">SDT prüft dabei die E-Rechnung. Fehlt etwas, wird nicht gebucht und du siehst genau, was fehlt.</p>
			<p class="gross">Gesamt: <strong>{{ euro(b.summen.brutto) }}</strong></p>
			<p v-if="meldung" class="fehlertext" role="alert">{{ meldung }}</p>
			<template #fuss>
				<button type="button" class="knopf knopf-leise" @click="fenster = ''">Abbrechen</button>
				<button type="button" class="knopf knopf-gold" :disabled="laeuft" @click="buchen">{{ laeuft ? "Buche …" : "Jetzt buchen" }}</button>
			</template>
		</Fenster>
		<Fenster v-if="fenster === 'loeschen'" titel="Entwurf löschen?" @zu="fenster = ''">
			<p>Der Entwurf {{ b.name }} wird gelöscht. Das lässt sich nicht rückgängig machen.</p>
			<p v-if="meldung" class="fehlertext" role="alert">{{ meldung }}</p>
			<template #fuss>
				<button type="button" class="knopf knopf-leise" @click="fenster = ''">Behalten</button>
				<button type="button" class="knopf knopf-gold" :disabled="laeuft" @click="loeschen">Löschen</button>
			</template>
		</Fenster>
		<Fenster v-if="fenster === 'ablehnen'" titel="Hat abgesagt" @zu="fenster = ''">
			<label class="feld">Warum? <small>Freiwillig, hilft dir später beim Auswerten</small>
				<input v-model="grund" placeholder="z. B. zu teuer, anderer Anbieter" />
			</label>
			<p v-if="meldung" class="fehlertext" role="alert">{{ meldung }}</p>
			<template #fuss>
				<button type="button" class="knopf knopf-leise" @click="fenster = ''">Abbrechen</button>
				<button type="button" class="knopf knopf-gold" :disabled="laeuft" @click="ablehnen">Als abgelehnt markieren</button>
			</template>
		</Fenster>
		<Fenster v-if="fenster === 'zahlung'" titel="Zahlung erfassen" @zu="fenster = ''">
			<form id="zahlung" class="zahlform" @submit.prevent="zahlen">
				<label class="feld">Betrag (€) <small>Noch offen: {{ euro(b.offen) }}</small>
					<input v-model.number="zahlung.betrag" type="number" min="0.01" :max="b.offen" step="0.01" required />
				</label>
				<label class="feld">Eingegangen am <input v-model="zahlung.datum" type="date" required /></label>
				<div class="feld">
					Wie bezahlt?
					<div class="wahl">
						<button v-for="x in ['Überweisung', 'Bar']" :key="x" type="button" :class="{ an: zahlung.art === x }" @click="zahlung.art = x">{{ x }}</button>
					</div>
				</div>
				<p v-if="meldung" class="fehlertext" role="alert">{{ meldung }}</p>
			</form>
			<template #fuss>
				<button type="button" class="knopf knopf-leise" @click="fenster = ''">Abbrechen</button>
				<button type="submit" form="zahlung" class="knopf knopf-gold" :disabled="laeuft">{{ laeuft ? "Speichere …" : "Zahlung speichern" }}</button>
			</template>
		</Fenster>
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
	margin-bottom: 14px;
}
.kopf {
	display: flex;
	align-items: flex-start;
	justify-content: space-between;
	gap: 16px;
	margin-bottom: 16px;
}
.kopf .art {
	margin: 0;
	font-weight: 600;
	color: var(--text-leise);
}
.kopf h1 {
	margin: 2px 0;
	font-size: 26px;
}
.kunde {
	text-decoration: none;
}
.kunde:hover {
	color: #7a5d1e;
}
.kopf :deep(.status) {
	font-size: 14px;
	padding: 6px 12px;
}
.leise {
	color: var(--text-leise);
	margin: 0;
}
.schritte {
	display: flex;
	gap: 10px;
	flex-wrap: wrap;
	margin-bottom: 16px;
}
.weg:hover {
	border-color: var(--fehler);
	color: var(--fehler);
}
.block {
	padding: 18px 22px;
	margin-bottom: 16px;
}
h2 {
	display: flex;
	align-items: center;
	gap: 8px;
	margin: 0 0 10px;
	font-size: 16px;
}
.erechnung {
	display: grid;
	gap: 10px;
	justify-items: start;
	border-left: 4px solid var(--stahl-300);
}
.erechnung h2 {
	margin: 0;
}
.erechnung.gut {
	border-left-color: #2e8b57;
}
.erechnung.schlecht {
	border-left-color: var(--fehler);
}
.fehlerliste {
	margin: 0;
	padding-left: 20px;
	color: var(--fehler);
}
.positionen {
	width: 100%;
	border-collapse: collapse;
	font-size: 14.5px;
}
th {
	text-align: left;
	font-size: 12.5px;
	color: var(--text-leise);
	padding: 6px;
	border-bottom: 1px solid var(--linie);
}
td {
	padding: 10px 6px;
	border-bottom: 1px solid var(--linie);
	vertical-align: top;
}
.r {
	text-align: right;
	white-space: nowrap;
	font-variant-numeric: tabular-nums;
}
.text {
	color: var(--text-leise);
	font-size: 13.5px;
	white-space: pre-line;
}
.summen {
	margin: 12px 0 0 auto;
	max-width: 340px;
	display: grid;
	gap: 4px;
	font-variant-numeric: tabular-nums;
}
.summen div {
	display: flex;
	justify-content: space-between;
	gap: 16px;
}
.summen .klein {
	font-size: 13px;
}
.gesamt {
	border-top: 2px solid var(--text);
	padding-top: 6px;
	font-weight: 700;
	font-size: 17px;
}
.offen {
	font-weight: 700;
	color: #8a5a00;
}
.offen.null {
	color: #1d6b37;
}
.notiz {
	margin: 16px 0 0;
	white-space: pre-line;
	color: var(--text-leise);
}
.zahlzeile {
	display: grid;
	grid-template-columns: 120px 1fr auto;
	padding: 8px 0;
	border-bottom: 1px solid var(--linie);
}
.zahlzeile:last-child {
	border-bottom: 0;
}
.verweis {
	display: flex;
	align-items: center;
	gap: 8px;
	padding: 6px 0;
	text-decoration: none;
	font-weight: 600;
}
.verweis:hover {
	color: #7a5d1e;
}
.gross {
	font-size: 17px;
}
.zahlform {
	display: grid;
	gap: 14px;
}
.wahl {
	display: grid;
	grid-template-columns: 1fr 1fr;
	background: var(--flaeche);
	border-radius: 12px;
	padding: 4px;
}
.wahl button {
	border: 0;
	background: none;
	padding: 9px;
	border-radius: 9px;
	font-weight: 600;
	cursor: pointer;
	color: var(--text-leise);
}
.wahl button.an {
	background: #fff;
	color: var(--text);
	box-shadow: 0 1px 4px rgba(0, 0, 0, 0.1);
}
</style>
