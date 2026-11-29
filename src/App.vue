<script setup lang="ts">
import { ref, watch } from "vue";
import { useRoute } from "vue-router";
import Kopfleiste from "./bausteine/Kopfleiste.vue";
import Seitenleiste from "./bausteine/Seitenleiste.vue";
import IntroFenster from "./bausteine/IntroFenster.vue";
import { sitzung } from "./sitzung";

const menueOffen = ref(false);
const intro = ref(false);
const route = useRoute();
watch(() => route.fullPath, () => (menueOffen.value = false));
</script>

<template>
	<Kopfleiste @menue="menueOffen = !menueOffen" @intro="intro = true" />
	<template v-if="sitzung.daten.angemeldet && route.name !== 'anmelden'">
		<Seitenleiste :offen="menueOffen" @zu="menueOffen = false" />
		<main class="inhalt mit-seite"><router-view /></main>
	</template>
	<main v-else class="inhalt"><router-view /></main>
	<IntroFenster v-if="intro" @zu="intro = false" />
</template>

<style scoped>
.inhalt {
	padding: calc(var(--kopf-hoehe) + 32px) 40px 48px;
	min-height: 100vh;
}
.mit-seite {
	margin-left: var(--seite-breite);
}
@media (max-width: 900px) {
	.mit-seite {
		margin-left: 0;
	}
	.inhalt {
		padding: calc(var(--kopf-hoehe) + 20px) 16px 32px;
	}
}
</style>
