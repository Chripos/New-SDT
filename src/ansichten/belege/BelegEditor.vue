<script setup lang="ts">
// Angebot oder Rechnung schreiben bzw. einen Entwurf ändern.
import { computed, onMounted, reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { ArrowLeft, Info } from "lucide-vue-next";
import { holen, senden } from "../../api";
import { euro } from "../../format";
import { ART, heute, plusTage, type Beleg, type EditorArt } from "../../belege";
import { useWoerter } from "../../woerter";
import KundeWahl from "../../bausteine/KundeWahl.vue";
import Positionen, { type Zeile } from "../../bausteine/Positionen.vue";

const props = defineProps<{ art: EditorArt; name?: string; kunde?: string }>();
const a = computed(() => ART[props.art]);
const w = useWoerter();
const router = useRouter();

const d = reactive({
	kunde: props.kunde || "",
	kunde_titel: "",
	datum: heute(),
	bis: plusTage(heute(), { angebot: 30, rechnung: 14, auftrag: 7 }[props.art]),
	notiz: "",
});
const zeilen = ref<Zeile[]>([{ leistung: "", titel: "", beschreibung: "", menge: 1, einheit: "", preis: 0 }]);
const bereit = ref(!props.name);
const fehler = ref("");
const laeuft = ref(false);
const pos = ref<InstanceType<typeof Positionen> | null>(null);

onMounted(async () => {
	if (!props.name) return;
	try {
		const b = await holen<Beleg>(a.value.ansehen, { name: props.name });
		if (!b.entwurf) {
			router.replace(`/r/${a.value.reiter}/${encodeURIComponent(b.name)}`);
			return;
		}
		Object.assign(d, { kunde: b.kunde, kunde_titel: b.kunde_name, datum: b.datum, bis: b.bis, notiz: b.notiz });
		zeilen.value = b.positionen.map((p) => {
			const frei = !p.leistung;
			let text = p.beschreibung || "";
			// Bei freien Positionen steht der Titel als erste Zeile in der Beschreibung.
			if (frei && p.name && text.startsWith(p.name)) text = text.slice(p.name.length).replace(/^\n+/, "");
			return { leistung: p.leistung, titel: p.name || "", beschreibung: text, menge: p.menge, einheit: p.einheit || "", preis: p.preis };
		});
		bereit.value = true;
	} catch (e: any) {
		fehler.value = e?.message || "Laden hat nicht geklappt.";
	}
});

const zahlungsziele = [7, 14, 30];
function zielSetzen(tage: number) {
	d.bis = plusTage(d.datum, tage);
}
const zielTage = computed(() => Math.round((new Date(d.bis).getTime() - new Date(d.datum).getTime()) / 86400000));

async function speichern() {
	fehler.value = "";
	if (!d.kunde) return (fehler.value = `Bitte oben auswählen: ${w.value.kunde}.`);
	const positionen = zeilen.value
		.filter((z) => z.titel.trim() || z.beschreibung.trim())
		.map((z) => ({
			leistung: z.leistung,
			beschreibung: z.leistung ? z.beschreibung.trim() : [z.titel.trim(), z.beschreibung.trim()].filter(Boolean).join("\n"),
			menge: Number(z.menge) || 0,
			preis: Number(z.preis) || 0,
		}));
	if (!positionen.length) return (fehler.value = "Bitte mindestens eine Position eintragen.");
	laeuft.value = true;
	try {
		const name = await senden<string>(a.value.speichern, {
			name: props.name || undefined,
			daten: { kunde: d.kunde, datum: d.datum, bis: d.bis, notiz: d.notiz, positionen },
		});
		router.replace(`/r/${a.value.reiter}/${encodeURIComponent(name)}`);
	} catch (e: any) {
		fehler.value = e?.message || "Speichern hat nicht geklappt.";
	} finally {
		laeuft.value = false;
	}
}
const zurueck = computed(() => (props.name ? `/r/${a.value.reiter}/${encodeURIComponent(props.name)}` : `/r/${a.value.reiter}`));
</script>

<template>
	<router-link :to="zurueck" class="zurueck"><ArrowLeft :size="18" /> {{ name ? "Zurück" : art === "auftrag" ? w.auftraege : `Alle ${a.mehrzahl}` }}</router-link>
	<h1>{{ name ? `${a.einzahl} ${name} ändern` : art === "auftrag" ? `Neuer ${w.auftrag}` : a.neu }}</h1>
	<p v-if="fehler && !bereit" class="fehlertext" role="alert">{{ fehler }}</p>

	<form v-if="bereit" class="formular" @submit.prevent="speichern">
		<section class="karte block">
			<div class="raster">
				<div class="feld kunde">
					<span>{{ w.kunde }} *</span>
					<KundeWahl v-model="d.kunde" :titel="d.kunde_titel" />
				</div>
				<label class="feld">{{ a.datumText }} <input v-model="d.datum" type="date" required /></label>
				<label class="feld">
					{{ a.bisText }}
					<input v-model="d.bis" type="date" :min="d.datum" />
				</label>
			</div>
			<div v-if="art === 'rechnung'" class="ziele">
				<span>Zahlungsziel:</span>
				<button v-for="t in zahlungsziele" :key="t" type="button" :class="{ an: zielTage === t }" @click="zielSetzen(t)">{{ t }} Tage</button>
			</div>
		</section>

		<section class="karte block">
			<h2>Positionen</h2>
			<Positionen ref="pos" v-model="zeilen" />
		</section>

		<section class="karte block">
			<label class="feld">
				<template v-if="art === 'auftrag'">Was ist zu tun? <small>Hinweise für die Mitarbeiter, z. B. Zugang, Material, Besonderheiten</small></template>
				<template v-else>Text unter den Positionen <small>z. B. Ausführungszeitraum, Hinweise, Dank</small></template>
				<textarea v-model="d.notiz" rows="3"></textarea>
			</label>
		</section>

		<div class="ende">
			<p class="hinweis"><Info :size="16" /> Netto {{ euro(pos?.netto ?? 0) }}. Die Umsatzsteuer rechnet SDT beim Speichern passend zu deinem Betrieb aus.</p>
			<p v-if="fehler" class="fehlertext" role="alert">{{ fehler }}</p>
			<div class="knoepfe">
				<router-link :to="zurueck" class="knopf knopf-leise">Abbrechen</router-link>
				<button type="submit" class="knopf knopf-gold" :disabled="laeuft">{{ laeuft ? "Speichere …" : art === "auftrag" ? `${w.auftrag} anlegen` : "Als Entwurf speichern" }}</button>
			</div>
		</div>
	</form>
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
	margin-bottom: 12px;
}
h1 {
	margin: 0 0 18px;
	font-size: 26px;
}
h2 {
	margin: 0 0 12px;
	font-size: 16px;
}
.formular {
	display: grid;
	gap: 16px;
}
.block {
	padding: 18px 22px;
}
.raster {
	display: grid;
	grid-template-columns: 2fr 1fr 1fr;
	gap: 14px;
	align-items: end;
}
.ziele {
	display: flex;
	align-items: center;
	gap: 8px;
	margin-top: 12px;
	flex-wrap: wrap;
	font-size: 14px;
	color: var(--text-leise);
}
.ziele button {
	border: 1px solid var(--linie);
	background: var(--karte);
	border-radius: 999px;
	padding: 5px 12px;
	cursor: pointer;
	font-weight: 600;
}
.ziele button.an {
	background: var(--stahl-800);
	color: var(--gold);
	border-color: var(--stahl-800);
}
.ende {
	display: grid;
	gap: 10px;
}
.hinweis {
	display: flex;
	align-items: center;
	gap: 8px;
	margin: 0;
	color: var(--text-leise);
	font-size: 14px;
}
.knoepfe {
	display: flex;
	justify-content: flex-end;
	gap: 10px;
}
@media (max-width: 760px) {
	.raster {
		grid-template-columns: 1fr 1fr;
	}
	.kunde {
		grid-column: 1 / -1;
	}
}
</style>
