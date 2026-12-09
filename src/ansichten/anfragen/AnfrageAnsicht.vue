<script setup lang="ts">
// Eine Anfrage: Wunsch, Kontakt und die nächsten Schritte (melden, Angebot, Kunde, Absage).
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { ArrowLeft, Pencil, Phone, Mail, MapPin, FileText, UserPlus, PhoneCall, XCircle, RotateCcw, User } from "lucide-vue-next";
import { holen, senden } from "../../api";
import { datum, euro } from "../../format";
import { useWoerter } from "../../woerter";
import StatusMarke from "../../bausteine/StatusMarke.vue";
import AnfrageFormular from "./AnfrageFormular.vue";

interface Anfrage {
	name: string; titel: string; person: string; firma: string; telefon: string; email: string; ort: string;
	wunsch: string; status: string; datum: string; kunde: string; darf_aendern: boolean;
	angebote: { name: string; datum: string; betrag: number; status: string }[];
}
const props = defineProps<{ name: string }>();
const w = useWoerter();
const router = useRouter();
const a = ref<Anfrage | null>(null);
const fehler = ref("");
const meldung = ref("");
const laeuft = ref(false);
const aendern = ref(false);

async function laden() {
	fehler.value = "";
	try {
		a.value = await holen<Anfrage>("sdt.belege.anfrage_ansehen", { name: props.name });
	} catch (e: any) {
		fehler.value = e?.status === 404 ? `Diese ${w.value.anfrage} gibt es nicht (mehr).` : e?.message || "Laden hat nicht geklappt.";
	}
}
onMounted(laden);

async function status(s: "neu" | "kontakt" | "abgesagt") {
	laeuft.value = true;
	meldung.value = "";
	try {
		await senden("sdt.belege.anfrage_status", { name: props.name, status: s });
		await laden();
	} catch (e: any) {
		meldung.value = e?.message || "Das hat nicht geklappt.";
	} finally {
		laeuft.value = false;
	}
}
async function zumKunden(danach: "kunde" | "angebot") {
	laeuft.value = true;
	meldung.value = "";
	try {
		const k = await senden<string>("sdt.belege.anfrage_zu_kunde", { name: props.name });
		router.push(danach === "angebot" ? `/r/angebote/neu?kunde=${encodeURIComponent(k)}` : `/r/kunden/${encodeURIComponent(k)}`);
	} catch (e: any) {
		meldung.value = e?.message || "Das hat nicht geklappt.";
	} finally {
		laeuft.value = false;
	}
}
function gespeichert() {
	aendern.value = false;
	laden();
}
</script>

<template>
	<router-link to="/r/anfragen" class="zurueck"><ArrowLeft :size="18" /> {{ w.anfragen }}</router-link>
	<p v-if="fehler" class="fehlertext" role="alert">{{ fehler }}</p>
	<template v-if="a">
		<header class="kopf">
			<div>
				<p class="art">{{ w.anfrage }} vom {{ datum(a.datum) }}</p>
				<h1>{{ a.titel }}</h1>
				<p v-if="a.firma && a.person" class="leise">{{ a.person }}</p>
			</div>
			<StatusMarke :status="a.status" />
		</header>

		<div class="schritte">
			<template v-if="a.status !== 'Ist Kunde' && a.status !== 'Abgesagt'">
				<button v-if="w.hat('angebote')" type="button" class="knopf knopf-gold" :disabled="laeuft" @click="zumKunden('angebot')">
					<FileText :size="17" /> Angebot schreiben
				</button>
				<button type="button" class="knopf" :class="w.hat('angebote') ? 'knopf-leise' : 'knopf-gold'" :disabled="laeuft" @click="zumKunden('kunde')">
					<UserPlus :size="17" /> Als {{ w.kunde }} anlegen
				</button>
				<button v-if="a.status === 'Neu'" type="button" class="knopf knopf-leise" :disabled="laeuft" @click="status('kontakt')">
					<PhoneCall :size="17" /> Habe mich gemeldet
				</button>
				<button type="button" class="knopf knopf-leise" :disabled="laeuft" @click="status('abgesagt')"><XCircle :size="17" /> Absagen</button>
			</template>
			<router-link v-if="a.kunde" :to="`/r/kunden/${encodeURIComponent(a.kunde)}`" class="knopf knopf-leise"><User :size="17" /> {{ w.kunde }} ansehen</router-link>
			<button v-if="a.status === 'Abgesagt'" type="button" class="knopf knopf-leise" :disabled="laeuft" @click="status('neu')"><RotateCcw :size="17" /> Wieder öffnen</button>
			<button v-if="a.darf_aendern" type="button" class="knopf knopf-leise" @click="aendern = true"><Pencil :size="17" /> Ändern</button>
		</div>
		<p v-if="meldung" class="fehlertext" role="alert">{{ meldung }}</p>

		<div class="raster">
			<section class="karte block">
				<h2>Was wird gewünscht?</h2>
				<p v-if="a.wunsch" class="wunsch">{{ a.wunsch }}</p>
				<p v-else class="leise">Noch nichts notiert.</p>
			</section>
			<section class="karte block">
				<h2>Kontakt</h2>
				<a v-if="a.telefon" :href="`tel:${a.telefon}`" class="zeile"><Phone :size="18" /> {{ a.telefon }}</a>
				<a v-if="a.email" :href="`mailto:${a.email}`" class="zeile"><Mail :size="18" /> {{ a.email }}</a>
				<p v-if="a.ort" class="zeile"><MapPin :size="18" /> {{ a.ort }}</p>
				<p v-if="!a.telefon && !a.email && !a.ort" class="leise">Keine Kontaktdaten.</p>
			</section>
		</div>
		<section v-if="a.angebote.length && w.hat('angebote')" class="karte block">
			<h2><FileText :size="18" /> Angebote</h2>
			<router-link v-for="q in a.angebote" :key="q.name" :to="`/r/angebote/${encodeURIComponent(q.name)}`" class="beleg">
				<span>{{ q.name }}</span><span>{{ datum(q.datum) }}</span><strong>{{ euro(q.betrag) }}</strong><StatusMarke :status="q.status" />
			</router-link>
		</section>

		<AnfrageFormular
			v-if="aendern"
			:name="a.name"
			:start="{ person: a.person, firma: a.firma, telefon: a.telefon, email: a.email, ort: a.ort, wunsch: a.wunsch }"
			@zu="aendern = false"
			@gespeichert="gespeichert"
		/>
	</template>
	<p v-else-if="!fehler" class="leer">Einen Moment …</p>
</template>

<style scoped>
.zurueck { display: inline-flex; align-items: center; gap: 6px; color: var(--text-leise); text-decoration: none; font-weight: 600; margin-bottom: 14px; }
.kopf { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 16px; }
.kopf .art { margin: 0; font-weight: 600; color: var(--text-leise); }
.kopf h1 { margin: 2px 0; font-size: 26px; }
.kopf :deep(.status) { font-size: 14px; padding: 6px 12px; }
.leise { color: var(--text-leise); margin: 0; }
.schritte { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 16px; }
.raster { display: grid; grid-template-columns: 2fr 1fr; gap: 16px; margin-bottom: 16px; }
.block { padding: 18px 22px; }
.raster + .block { margin-bottom: 16px; }
h2 { display: flex; align-items: center; gap: 8px; margin: 0 0 10px; font-size: 16px; }
.wunsch { margin: 0; white-space: pre-line; }
.zeile { display: flex; align-items: center; gap: 10px; margin: 0 0 10px; color: inherit; text-decoration: none; }
a.zeile:hover { color: #7a5d1e; }
.beleg { display: grid; grid-template-columns: 1fr 110px 110px auto; gap: 10px; align-items: center; padding: 9px 0; border-bottom: 1px solid var(--linie); text-decoration: none; }
.beleg:last-child { border-bottom: 0; }
.beleg strong { text-align: right; }
@media (max-width: 760px) { .raster { grid-template-columns: 1fr; } }
</style>
