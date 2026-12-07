<script setup lang="ts">
// Status als Marke. Ein Klick erklärt, was der Status bedeutet (Regel: alles im Knopf-Stil ist anklickbar).
import { ref } from "vue";
import Fenster from "./Fenster.vue";
import { STATUS_HILFE, statusFarbe } from "../belege";

const props = defineProps<{ status: string }>();
const auf = ref(false);
function oeffnen(e: Event) {
	e.stopPropagation();
	auf.value = true;
}
</script>

<template>
	<button type="button" class="status" :class="statusFarbe(props.status)" :title="`Was heißt „${status}“?`" @click="oeffnen" @keydown.enter.stop>
		{{ status }}
	</button>
	<Teleport to="body">
		<Fenster v-if="auf" :titel="`Status: ${status}`" @zu="auf = false">
			<p class="text">{{ STATUS_HILFE[status] || "Zu diesem Status gibt es noch keine Erklärung." }}</p>
		</Fenster>
	</Teleport>
</template>

<style scoped>
.status {
	font: inherit;
	font-size: 12.5px;
	font-weight: 600;
	padding: 3px 9px;
	border-radius: 6px;
	border: 0;
	cursor: help;
	white-space: nowrap;
}
.status:hover {
	filter: brightness(0.95);
	text-decoration: underline dotted;
}
.gruen { background: #e3f4e8; color: #1d6b37; }
.gelb { background: #fbf1d9; color: #7a5d1e; }
.rot { background: #fbe4e2; color: #a12a20; }
.blau { background: #e3edf9; color: #1f4f86; }
.grau { background: #fff; color: var(--text-leise); box-shadow: inset 0 0 0 1px var(--linie); }
.text {
	margin: 0;
	font-weight: 400;
}
</style>
