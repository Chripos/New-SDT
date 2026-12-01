<script setup lang="ts">
// Ein Fenster über der Seite (Formular oder Erklärung). Schließt mit Esc oder „Schließen“.
import { onMounted, onUnmounted } from "vue";
import { X } from "lucide-vue-next";

defineProps<{ titel: string; breit?: boolean }>();
const emit = defineEmits<{ zu: [] }>();
const taste = (e: KeyboardEvent) => e.key === "Escape" && emit("zu");
onMounted(() => document.addEventListener("keydown", taste));
onUnmounted(() => document.removeEventListener("keydown", taste));
</script>

<template>
	<div class="schleier" @mousedown.self="emit('zu')">
		<section class="fenster karte" :class="{ breit }" role="dialog" aria-modal="true" :aria-label="titel">
			<header>
				<h2>{{ titel }}</h2>
				<button type="button" class="zu" aria-label="Schließen" @click="emit('zu')"><X :size="20" /></button>
			</header>
			<div class="inhalt"><slot /></div>
			<footer v-if="$slots.fuss"><slot name="fuss" /></footer>
		</section>
	</div>
</template>

<style scoped>
.schleier {
	position: fixed;
	inset: 0;
	z-index: 90;
	background: rgba(20, 23, 27, 0.55);
	display: grid;
	place-items: center;
	padding: 16px;
}
.fenster {
	width: min(520px, 100%);
	max-height: calc(100vh - 32px);
	display: flex;
	flex-direction: column;
	box-shadow: 0 24px 60px rgba(0, 0, 0, 0.3);
}
.fenster.breit {
	width: min(720px, 100%);
}
header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 18px 22px;
	border-bottom: 1px solid var(--linie);
}
h2 {
	margin: 0;
	font-size: 19px;
}
.zu {
	background: none;
	border: 0;
	cursor: pointer;
	color: var(--text-leise);
	padding: 6px;
	border-radius: 8px;
}
.zu:hover {
	background: var(--flaeche);
}
.inhalt {
	padding: 20px 22px;
	overflow-y: auto;
}
footer {
	display: flex;
	justify-content: flex-end;
	gap: 10px;
	padding: 14px 22px;
	border-top: 1px solid var(--linie);
}
</style>
