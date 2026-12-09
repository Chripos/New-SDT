<script setup lang="ts">
// Reiter links, genau die der eingestellten Branche (aus dem Branchenpaket).
import { computed } from "vue";
import Symbol from "./Symbol.vue";
import { sitzung } from "../sitzung";

defineProps<{ offen: boolean }>();
defineEmits<{ zu: [] }>();

const reiter = computed(() => sitzung.daten.reiter || []);

// Ab Mittelstand: Reiter nach Bereichen (Verkauf, Arbeit, Geld, Betrieb) mit Überschrift.
const gruppen = computed(() => {
	const g = sitzung.daten.betrieb?.groesse;
	if (!g?.gruppiert) return [{ name: "", reiter: reiter.value }];
	const ohne = reiter.value.filter((r) => !r.bereich);
	return [
		{ name: "", reiter: ohne.filter((r) => r.id === "start") },
		...g.bereiche.map((b) => ({ name: b.name, reiter: reiter.value.filter((r) => r.bereich === b.schluessel) })),
		{ name: "", reiter: ohne.filter((r) => r.id !== "start") },
	].filter((x) => x.reiter.length);
});
const betrieb = computed(() => sitzung.daten.betrieb);
const ziel = (id: string) => (id === "start" ? "/" : `/r/${id}`);
</script>

<template>
	<div class="schleier" :class="{ offen }" @click="$emit('zu')"></div>
	<nav class="seite" :class="{ offen }" aria-label="Reiter">
		<div class="betrieb">
			<img v-if="betrieb?.logo" :src="betrieb.logo" alt="" class="betrieb-logo" />
			<div>
				<strong>{{ betrieb?.firma || "Dein Betrieb" }}</strong>
				<span>{{ betrieb?.branche }}</span>
			</div>
		</div>
		<template v-for="(g, i) in gruppen" :key="i">
			<h2 v-if="g.name" class="bereich">{{ g.name }}</h2>
			<ul :class="{ abstand: i > 0 && !g.name }">
				<li v-for="r in g.reiter" :key="r.id">
					<router-link :to="ziel(r.id)" class="reiter" :title="r.hilfe" @click="$emit('zu')">
						<Symbol :name="r.icon" />
						<span>{{ r.label }}</span>
					</router-link>
				</li>
			</ul>
		</template>
	</nav>
</template>

<style scoped>
.seite {
	position: fixed;
	top: var(--kopf-hoehe);
	bottom: 0;
	left: 0;
	width: var(--seite-breite);
	background: var(--stahl-800);
	color: var(--stahl-200);
	overflow-y: auto;
	/* Abstand unter der Kopfleiste, erst dann die Liste */
	padding: 28px 14px 24px;
	z-index: 40;
}
.betrieb {
	display: flex;
	align-items: center;
	gap: 10px;
	padding: 0 10px 18px;
	margin-bottom: 14px;
	border-bottom: 1px solid var(--stahl-600);
}
.betrieb-logo {
	width: 40px;
	height: 40px;
	object-fit: contain;
	border-radius: 8px;
	background: #fff;
	padding: 3px;
}
.betrieb strong {
	display: block;
	color: #fff;
	font-size: 15px;
	line-height: 1.25;
}
.betrieb span {
	font-size: 12.5px;
	color: var(--gold);
}
ul {
	list-style: none;
	margin: 0;
	padding: 0;
	display: grid;
	gap: 3px;
}
.bereich {
	margin: 18px 12px 6px;
	font-size: 11.5px;
	font-weight: 700;
	letter-spacing: 0.12em;
	text-transform: uppercase;
	color: var(--stahl-300);
}
ul.abstand {
	margin-top: 14px;
	padding-top: 14px;
	border-top: 1px solid var(--stahl-600);
}
.reiter {
	display: flex;
	align-items: center;
	gap: 12px;
	padding: 10px 12px;
	border-radius: 10px;
	text-decoration: none;
	color: var(--stahl-200);
	font-weight: 500;
}
.reiter:hover {
	background: var(--stahl-700);
	color: #fff;
}
.reiter.router-link-exact-active,
.reiter.router-link-active:not([href="/"]) {
	background: var(--gold-zart);
	color: var(--gold-hell);
	box-shadow: inset 3px 0 0 var(--gold);
}
.schleier {
	display: none;
}
@media (max-width: 900px) {
	.seite {
		transform: translateX(-100%);
		transition: transform 0.2s ease;
		box-shadow: 8px 0 24px rgba(0, 0, 0, 0.3);
	}
	.seite.offen {
		transform: none;
	}
	.schleier.offen {
		display: block;
		position: fixed;
		inset: var(--kopf-hoehe) 0 0 0;
		background: rgba(0, 0, 0, 0.4);
		z-index: 39;
	}
}
</style>
