<script setup lang="ts">
// Kunden suchen und wählen (für Angebote und Rechnungen). Fehlt er, gleich hier anlegen.
import { onMounted, ref, watch } from "vue";
import { Plus, Search, X } from "lucide-vue-next";
import { holen } from "../api";
import { useWoerter } from "../woerter";
import KundeFormular from "./KundeFormular.vue";

const kunde = defineModel<string>({ required: true });
const props = defineProps<{ titel?: string }>();
const w = useWoerter();

const text = ref(props.titel || "");
const gewaehlt = ref(props.titel || "");
const treffer = ref<{ name: string; titel: string; ort: string }[]>([]);
const auf = ref(false);
const neu = ref(false);

let warte: ReturnType<typeof setTimeout> | undefined;
async function suchen() {
	const r = await holen<{ kunden: { name: string; titel: string; ort: string }[] }>("sdt.kunden.liste", { suche: text.value }).catch(() => null);
	treffer.value = r?.kunden.slice(0, 8) || [];
}
watch(text, (t) => {
	if (t === gewaehlt.value) return;
	auf.value = true;
	clearTimeout(warte);
	warte = setTimeout(suchen, 200);
});
onMounted(async () => {
	if (kunde.value && !gewaehlt.value) {
		const k = await holen<{ titel: string }>("sdt.kunden.ansehen", { name: kunde.value }).catch(() => null);
		if (k) text.value = gewaehlt.value = k.titel;
	}
});
function waehlen(name: string, titel: string) {
	kunde.value = name;
	text.value = gewaehlt.value = titel;
	auf.value = false;
}
function leeren() {
	kunde.value = "";
	text.value = gewaehlt.value = "";
	suchen();
	auf.value = true;
}
async function angelegt(name: string) {
	neu.value = false;
	const k = await holen<{ titel: string }>("sdt.kunden.ansehen", { name }).catch(() => null);
	waehlen(name, k?.titel || name);
}
</script>

<template>
	<div class="wahl">
		<label class="suche">
			<Search :size="18" aria-hidden="true" />
			<input
				v-model="text"
				:aria-label="`${w.kunde} wählen`"
				:placeholder="`${w.kunde} suchen …`"
				:readonly="!!kunde"
				@focus="!kunde && (auf = true, suchen())"
			/>
			<button v-if="kunde" type="button" class="leeren" :title="`Andere Auswahl`" @click="leeren"><X :size="16" /></button>
		</label>
		<div v-if="auf && !kunde" class="treffer karte">
			<button v-for="t in treffer" :key="t.name" type="button" @mousedown.prevent="waehlen(t.name, t.titel)">
				<strong>{{ t.titel }}</strong> <span>{{ t.ort }}</span>
			</button>
			<p v-if="!treffer.length" class="nix">Kein {{ w.kunde }} gefunden.</p>
			<button type="button" class="anlegen" @mousedown.prevent="neu = true; auf = false"><Plus :size="16" /> {{ w.kunde }} neu anlegen</button>
		</div>
		<Teleport to="body">
			<KundeFormular v-if="neu" :start="{ titel: text }" @zu="neu = false" @gespeichert="angelegt" />
		</Teleport>
	</div>
</template>

<style scoped>
.wahl {
	position: relative;
}
.suche {
	position: relative;
	display: flex;
	align-items: center;
}
.suche > svg {
	position: absolute;
	left: 13px;
	color: var(--text-leise);
}
.suche input {
	width: 100%;
	padding-left: 40px;
	font-weight: 600;
}
.leeren {
	position: absolute;
	right: 8px;
	background: var(--flaeche);
	border: 0;
	border-radius: 8px;
	padding: 5px;
	cursor: pointer;
	display: grid;
}
.treffer {
	position: absolute;
	z-index: 20;
	left: 0;
	right: 0;
	top: calc(100% + 4px);
	box-shadow: 0 12px 30px rgba(0, 0, 0, 0.12);
	overflow: hidden;
}
.treffer button {
	display: flex;
	width: 100%;
	gap: 10px;
	align-items: center;
	padding: 10px 14px;
	border: 0;
	background: none;
	cursor: pointer;
	text-align: left;
	border-bottom: 1px solid var(--linie);
}
.treffer button:hover {
	background: #fafaf7;
}
.treffer span {
	color: var(--text-leise);
	font-size: 13px;
}
.treffer .anlegen {
	color: #7a5d1e;
	font-weight: 600;
	border-bottom: 0;
}
.nix {
	margin: 0;
	padding: 10px 14px;
	color: var(--text-leise);
}
</style>
