<script setup lang="ts">
// Neue Anfrage aufnehmen (z. B. am Telefon) oder ändern. Nur ein Name ist Pflicht.
import { reactive, ref } from "vue";
import Fenster from "../../bausteine/Fenster.vue";
import { senden } from "../../api";
import { useWoerter } from "../../woerter";

export interface AnfrageDaten {
	person: string;
	firma: string;
	telefon: string;
	email: string;
	ort: string;
	wunsch: string;
}
const props = defineProps<{ name?: string; start?: Partial<AnfrageDaten> }>();
const emit = defineEmits<{ zu: []; gespeichert: [name: string] }>();
const w = useWoerter();
const d = reactive<AnfrageDaten>({ person: "", firma: "", telefon: "", email: "", ort: "", wunsch: "", ...props.start });
const fehler = ref("");
const laeuft = ref(false);

async function speichern() {
	fehler.value = "";
	if (!d.person.trim() && !d.firma.trim()) return (fehler.value = "Bitte einen Namen eingeben (Person oder Firma).");
	laeuft.value = true;
	try {
		emit("gespeichert", await senden<string>("sdt.belege.anfrage_speichern", { name: props.name || undefined, daten: { ...d } }));
	} catch (e: any) {
		fehler.value = e?.message || "Speichern hat nicht geklappt.";
	} finally {
		laeuft.value = false;
	}
}
</script>

<template>
	<Fenster :titel="name ? `${w.anfrage} ändern` : `${w.anfrage} aufnehmen`" @zu="emit('zu')">
		<form id="anfrage-formular" class="formular" @submit.prevent="speichern">
			<div class="zwei">
				<label class="feld">Name <input v-model="d.person" autofocus placeholder="z. B. Anna Schmidt" /></label>
				<label class="feld">Firma <small>falls eine Firma anfragt</small><input v-model="d.firma" /></label>
			</div>
			<div class="zwei">
				<label class="feld">Telefon <input v-model="d.telefon" type="tel" /></label>
				<label class="feld">E-Mail <input v-model="d.email" type="email" /></label>
			</div>
			<label class="feld">Ort <input v-model="d.ort" placeholder="z. B. Langenfeld" /></label>
			<label class="feld">
				Was wird gewünscht?
				<small>So genau wie möglich, z. B. was, wo, bis wann</small>
				<textarea v-model="d.wunsch" rows="4"></textarea>
			</label>
			<p v-if="fehler" class="fehlertext" role="alert">{{ fehler }}</p>
		</form>
		<template #fuss>
			<button type="button" class="knopf knopf-leise" @click="emit('zu')">Abbrechen</button>
			<button type="submit" form="anfrage-formular" class="knopf knopf-gold" :disabled="laeuft">{{ laeuft ? "Speichere …" : "Speichern" }}</button>
		</template>
	</Fenster>
</template>

<style scoped>
.formular {
	display: grid;
	gap: 14px;
}
.zwei {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 12px;
	align-items: end;
}
@media (max-width: 520px) {
	.zwei {
		grid-template-columns: 1fr;
	}
}
</style>
