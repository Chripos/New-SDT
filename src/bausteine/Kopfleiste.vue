<script setup lang="ts">
// Große Kopfleiste: Zahnrad-Logo, Name, Schutzhinweis, Intro, Benutzer.
import { Menu, LogOut, Play } from "lucide-vue-next";
import { useRouter } from "vue-router";
import { abmelden, sitzung } from "../sitzung";

defineEmits<{ menue: []; intro: [] }>();
const router = useRouter();

async function raus() {
	await abmelden();
	router.replace({ name: "anmelden" });
}
</script>

<template>
	<header class="kopf" role="banner">
		<button v-if="sitzung.daten.angemeldet" class="menue" type="button" aria-label="Menü öffnen" @click="$emit('menue')">
			<Menu :size="26" />
		</button>
		<router-link to="/" class="marke" aria-label="Zur Startseite">
			<img src="/sdt-zahnrad.png" alt="SDT-Zahnrad" class="logo" />
			<span class="marke-text">
				<strong>SDT</strong>
				<span>Super Duper Team</span>
			</span>
		</router-link>
		<p class="schutz">
			© 2026 SDT · Super Duper Team. Alle Rechte vorbehalten.
			<span class="lang">Vervielfältigung und Weitergabe ohne schriftliche Genehmigung untersagt.</span>
		</p>
		<div class="rechts">
			<button type="button" class="knopf knopf-rand intro" title="Das SDT-Intro noch einmal ansehen" @click="$emit('intro')">
				<Play :size="16" /> <span>Intro</span>
			</button>
			<div v-if="sitzung.daten.angemeldet" class="wer">
				<span class="wer-name">{{ sitzung.daten.benutzer?.name }}</span>
				<button type="button" class="raus" title="Abmelden" aria-label="Abmelden" @click="raus">
					<LogOut :size="18" />
				</button>
			</div>
		</div>
	</header>
</template>

<style scoped>
.kopf {
	position: fixed;
	inset: 0 0 auto 0;
	z-index: 50;
	height: var(--kopf-hoehe);
	display: flex;
	align-items: center;
	gap: 20px;
	padding: 0 28px;
	background: linear-gradient(180deg, var(--stahl-700), var(--stahl-900));
	border-bottom: 2px solid var(--gold);
	color: var(--stahl-200);
	box-shadow: 0 6px 18px rgba(0, 0, 0, 0.18);
}
.menue {
	display: none;
	background: none;
	border: 0;
	color: var(--gold);
	cursor: pointer;
	padding: 6px;
}
.marke {
	display: flex;
	align-items: center;
	gap: 16px;
	text-decoration: none;
	flex: none;
}
.logo {
	width: 72px;
	height: 72px;
	filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.5));
}
.marke-text {
	display: flex;
	flex-direction: column;
	line-height: 1.05;
}
.marke-text strong {
	color: var(--gold);
	font-size: 34px;
	letter-spacing: 0.12em;
	font-weight: 800;
}
.marke-text span {
	color: var(--stahl-200);
	font-size: 14px;
	letter-spacing: 0.22em;
	text-transform: uppercase;
	margin-top: 4px;
}
.schutz {
	flex: 1;
	min-width: 0;
	margin: 0;
	text-align: center;
	font-size: 12px;
	color: var(--stahl-300);
}
.rechts {
	display: flex;
	align-items: center;
	gap: 14px;
	flex: none;
}
.wer {
	display: flex;
	align-items: center;
	gap: 8px;
	padding-left: 14px;
	border-left: 1px solid var(--stahl-600);
}
.wer-name {
	color: #fff;
	font-weight: 600;
}
.raus {
	background: none;
	border: 0;
	color: var(--stahl-300);
	cursor: pointer;
	padding: 6px;
	border-radius: 8px;
}
.raus:hover {
	color: var(--gold);
	background: var(--gold-zart);
}
@media (max-width: 1100px) {
	.schutz .lang {
		display: none;
	}
}
@media (max-width: 900px) {
	.menue {
		display: block;
	}
	.kopf {
		padding: 0 14px;
		gap: 10px;
	}
	.schutz,
	.wer-name {
		display: none;
	}
}
@media (max-width: 760px) {
	.logo {
		width: 54px;
		height: 54px;
	}
	.marke-text strong {
		font-size: 26px;
	}
	.marke-text span {
		font-size: 11px;
	}
	.intro span {
		display: none;
	}
	.intro {
		padding: 9px;
	}
}
@media (max-width: 420px) {
	.marke-text span {
		display: none;
	}
}
</style>
