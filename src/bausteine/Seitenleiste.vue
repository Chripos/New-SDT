<script setup lang="ts">
// Reiter links, genau die der eingestellten Branche (aus dem Branchenpaket).
import { computed } from "vue";
import Symbol from "./Symbol.vue";
import { sitzung } from "../sitzung";

defineProps<{ offen: boolean }>();
defineEmits<{ zu: [] }>();

const reiter = computed(() => sitzung.daten.reiter || []);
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
		<ul>
			<li v-for="r in reiter" :key="r.id">
				<router-link :to="ziel(r.id)" class="reiter" :title="r.hilfe" @click="$emit('zu')">
					<Symbol :name="r.icon" />
					<span>{{ r.label }}</span>
				</router-link>
			</li>
		</ul>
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
.reiter.router-link-exact-active {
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
