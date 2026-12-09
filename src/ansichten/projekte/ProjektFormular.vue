<script setup lang="ts">
// Projekt anlegen oder Grunddaten ändern (Name, Kunde, Adresse, Notiz).
import { reactive, ref } from "vue";
import Fenster from "../../bausteine/Fenster.vue";
import KundeWahl from "../../bausteine/KundeWahl.vue";
import { senden } from "../../api";
import { useWoerter } from "../../woerter";

export interface ProjektDaten { titel: string; kunde: string; kunde_name?: string; adresse: string; notiz: string }
const props = defineProps<{ name?: string; start?: Partial<ProjektDaten>; ueberschrift: string }>();
const emit = defineEmits<{ zu: []; gespeichert: [name: string] }>();
const w = useWoerter();
const d = reactive<ProjektDaten>({ titel: "", kunde: "", adresse: "", notiz: "", ...props.start });
const fehler = ref("");
const laeuft = ref(false);

async function speichern() {
	fehler.value = "";
	if (!d.titel.trim()) return (fehler.value = "Bitte einen Namen eingeben.");
	laeuft.value = true;
	try {
		const daten = { titel: d.titel, kunde: d.kunde, adresse: d.adresse, notiz: d.notiz };
		emit("gespeichert", await senden<string>("sdt.projekte.projekt_speichern", { name: props.name || undefined, daten }));
	} catch (e: any) {
		fehler.value = e?.message || "Speichern hat nicht geklappt.";
	} finally {
		laeuft.value = false;
	}
}
</script>

<template>
	<Fenster :titel="ueberschrift" @zu="emit('zu')">
		<form id="projekt-formular" class="formular" @submit.prevent="speichern">
			<label class="feld">Name * <small>So findest du es wieder, z. B. „Dach Becker, Lindenweg“</small>
				<input v-model="d.titel" autofocus />
			</label>
			<div class="feld">{{ w.kunde }} <small>Für wen? Wird für das Angebot gebraucht.</small>
				<KundeWahl v-model="d.kunde" :titel="d.kunde_name" />
			</div>
			<label class="feld">Wo? <small>Nur ausfüllen, wenn es eine andere Adresse ist als beim {{ w.kunde }}</small>
				<textarea v-model="d.adresse" rows="2" placeholder="Straße Hausnummer&#10;PLZ Ort"></textarea>
			</label>
			<label class="feld">Notiz <textarea v-model="d.notiz" rows="3"></textarea></label>
			<p v-if="fehler" class="fehlertext" role="alert">{{ fehler }}</p>
		</form>
		<template #fuss>
			<button type="button" class="knopf knopf-leise" @click="emit('zu')">Abbrechen</button>
			<button type="submit" form="projekt-formular" class="knopf knopf-gold" :disabled="laeuft">{{ laeuft ? "Speichere …" : "Speichern" }}</button>
		</template>
	</Fenster>
</template>

<style scoped>
.formular { display: grid; gap: 14px; }
</style>
