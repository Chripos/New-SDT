<script setup lang="ts">
// Das SDT-Intro groß über dem ganzen Bildschirm (Video liegt in apps/sdt).
import { onMounted, onUnmounted, ref } from "vue";

const VIDEO = "/assets/sdt/video/sdt-intro.mp4";
const emit = defineEmits<{ zu: [] }>();
const video = ref<HTMLVideoElement>();

function taste(e: KeyboardEvent) {
	if (e.key === "Escape") emit("zu");
}
onMounted(() => {
	document.addEventListener("keydown", taste);
	video.value?.play().catch(() => null);
});
onUnmounted(() => document.removeEventListener("keydown", taste));
</script>

<template>
	<div class="intro" role="dialog" aria-label="SDT-Intro">
		<video ref="video" :src="VIDEO" playsinline @ended="emit('zu')"></video>
		<button type="button" class="knopf knopf-gold zu" @click="emit('zu')">Weiter zu SDT</button>
	</div>
</template>

<style scoped>
.intro {
	position: fixed;
	inset: 0;
	z-index: 100;
	background: #000;
	display: flex;
	align-items: center;
	justify-content: center;
}
video {
	width: 100%;
	height: 100%;
	object-fit: contain;
}
.zu {
	position: absolute;
	right: 24px;
	bottom: 24px;
}
</style>
