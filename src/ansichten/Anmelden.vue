<script setup lang="ts">
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { anmelden, sitzung } from "../sitzung";

const email = ref("");
const passwort = ref("");
const fehler = ref("");
const laeuft = ref(false);
const router = useRouter();
const route = useRoute();

async function los() {
	fehler.value = "";
	if (!email.value || !passwort.value) {
		fehler.value = "Bitte E-Mail und Passwort eingeben.";
		return;
	}
	laeuft.value = true;
	try {
		const d = await anmelden(email.value.trim(), passwort.value);
		if (d.einrichtung) return window.location.assign("/einrichtung");
		const weiter = String(route.query.weiter || "/");
		router.replace(weiter.startsWith("/") && !weiter.startsWith("//") ? weiter : "/");
	} catch (e: any) {
		fehler.value =
			e?.status === 401 ? "E-Mail oder Passwort stimmt nicht." : e?.message || "Anmelden hat nicht geklappt.";
	} finally {
		laeuft.value = false;
	}
}
</script>

<template>
	<section class="anmelden karte">
		<img src="/sdt-zahnrad.png" alt="" class="zahnrad" />
		<h1>Willkommen bei SDT</h1>
		<p class="zeile">{{ sitzung.daten.ueber?.zeile || "Die Verwaltung für deinen Betrieb, alles an einem Ort." }}</p>
		<form @submit.prevent="los" novalidate>
			<label>
				<span>E-Mail</span>
				<input v-model="email" type="email" autocomplete="username" placeholder="name@betrieb.de" autofocus />
			</label>
			<label>
				<span>Passwort</span>
				<input v-model="passwort" type="password" autocomplete="current-password" />
			</label>
			<p v-if="fehler" class="fehler" role="alert">{{ fehler }}</p>
			<button class="knopf knopf-gold" type="submit" :disabled="laeuft">
				{{ laeuft ? "Einen Moment …" : "Anmelden" }}
			</button>
		</form>
	</section>
</template>

<style scoped>
.anmelden {
	max-width: 420px;
	margin: 24px auto 0;
	padding: 36px 32px 32px;
	text-align: center;
	box-shadow: 0 12px 40px rgba(20, 23, 27, 0.08);
}
.zahnrad {
	width: 96px;
	height: 96px;
}
h1 {
	margin: 12px 0 4px;
	font-size: 26px;
}
.zeile {
	margin: 0 0 24px;
	color: var(--text-leise);
}
form {
	display: grid;
	gap: 16px;
	text-align: left;
}
label {
	display: grid;
	gap: 6px;
	font-weight: 600;
	font-size: 14px;
}
input {
	font: inherit;
	padding: 12px 14px;
	border: 1px solid var(--linie);
	border-radius: 10px;
	background: #fff;
}
input:focus {
	outline: none;
	border-color: var(--gold);
	box-shadow: 0 0 0 3px var(--gold-zart);
}
.fehler {
	margin: 0;
	color: var(--fehler);
	font-size: 14px;
}
.knopf {
	padding: 13px;
	font-size: 16px;
}
</style>
