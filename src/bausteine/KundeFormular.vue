<script setup lang="ts">
// Formular „Kunde anlegen / ändern“: alles in einem Fenster, nur der Name ist Pflicht.
import { reactive, ref } from "vue";
import Fenster from "./Fenster.vue";
import { senden } from "../api";
import { useWoerter } from "../woerter";

export interface KundeDaten {
	titel: string;
	typ: "Privat" | "Firma";
	ansprechpartner: string;
	telefon: string;
	email: string;
	strasse: string;
	plz: string;
	ort: string;
	steuer_id: string;
	notiz: string;
}

const props = defineProps<{ name?: string; start?: Partial<KundeDaten> }>();
const emit = defineEmits<{ zu: []; gespeichert: [name: string] }>();
const w = useWoerter();

const d = reactive<KundeDaten>({
	titel: "", typ: "Privat", ansprechpartner: "", telefon: "", email: "", strasse: "", plz: "", ort: "",
	steuer_id: "", notiz: "", ...props.start,
});
const fehler = ref("");
const laeuft = ref(false);

async function speichern() {
	fehler.value = "";
	if (!d.titel.trim()) {
		fehler.value = "Bitte einen Namen eingeben.";
		return;
	}
	laeuft.value = true;
	try {
		const name = props.name
			? await senden<string>("sdt.kunden.aendern", { name: props.name, daten: { ...d } })
			: await senden<string>("sdt.kunden.anlegen", { daten: { ...d } });
		emit("gespeichert", name);
	} catch (e: any) {
		fehler.value = e?.message || "Speichern hat nicht geklappt.";
	} finally {
		laeuft.value = false;
	}
}
</script>

<template>
	<Fenster :titel="name ? `${w.kunde} ändern` : `${w.kunde} anlegen`" @zu="emit('zu')">
		<form id="kunde-formular" class="formular" @submit.prevent="speichern">
			<div class="typ" role="radiogroup" aria-label="Art">
				<button type="button" :class="{ an: d.typ === 'Privat' }" @click="d.typ = 'Privat'">Privatperson</button>
				<button type="button" :class="{ an: d.typ === 'Firma' }" @click="d.typ = 'Firma'">Firma</button>
			</div>
			<p class="hinweis">
				{{ d.typ === "Firma" ? "Firmen bekommen ihre Rechnung als E-Rechnung." : "Privatleute bekommen eine normale PDF-Rechnung." }}
			</p>
			<label class="feld">
				{{ d.typ === "Firma" ? "Firmenname" : "Vor- und Nachname" }} *
				<input v-model="d.titel" autofocus :placeholder="d.typ === 'Firma' ? 'z. B. Bau Müller GmbH' : 'z. B. Anna Schmidt'" />
			</label>
			<label v-if="d.typ === 'Firma'" class="feld">
				Ansprechpartner
				<input v-model="d.ansprechpartner" placeholder="z. B. Peter Müller" />
			</label>
			<div class="zwei">
				<label class="feld">Telefon <input v-model="d.telefon" type="tel" /></label>
				<label class="feld">E-Mail <input v-model="d.email" type="email" /></label>
			</div>
			<label class="feld">Straße und Hausnummer <input v-model="d.strasse" /></label>
			<div class="plz-ort">
				<label class="feld">PLZ <input v-model="d.plz" inputmode="numeric" maxlength="5" /></label>
				<label class="feld">Ort <input v-model="d.ort" /></label>
			</div>
			<label v-if="d.typ === 'Firma'" class="feld">
				USt-IdNr. <small>Nur wenn vorhanden, z. B. DE123456789</small>
				<input v-model="d.steuer_id" />
			</label>
			<label class="feld">Notiz <textarea v-model="d.notiz" rows="2" placeholder="z. B. Schlüssel beim Nachbarn"></textarea></label>
			<p v-if="fehler" class="fehlertext" role="alert">{{ fehler }}</p>
		</form>
		<template #fuss>
			<button type="button" class="knopf knopf-leise" @click="emit('zu')">Abbrechen</button>
			<button type="submit" form="kunde-formular" class="knopf knopf-gold" :disabled="laeuft">
				{{ laeuft ? "Speichere …" : "Speichern" }}
			</button>
		</template>
	</Fenster>
</template>

<style scoped>
.formular {
	display: grid;
	gap: 14px;
}
.typ {
	display: grid;
	grid-template-columns: 1fr 1fr;
	background: var(--flaeche);
	border-radius: 12px;
	padding: 4px;
}
.typ button {
	border: 0;
	background: none;
	padding: 10px;
	border-radius: 9px;
	font-weight: 600;
	cursor: pointer;
	color: var(--text-leise);
}
.typ button.an {
	background: #fff;
	color: var(--text);
	box-shadow: 0 1px 4px rgba(0, 0, 0, 0.1);
}
.hinweis {
	margin: -6px 0 0;
	font-size: 13px;
	color: var(--text-leise);
}
.zwei {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 12px;
}
.plz-ort {
	display: grid;
	grid-template-columns: 110px 1fr;
	gap: 12px;
}
@media (max-width: 520px) {
	.zwei {
		grid-template-columns: 1fr;
	}
}
</style>
