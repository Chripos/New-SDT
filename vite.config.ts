import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

// Beim Entwickeln leitet Vite alle ERPNext-Pfade an SDT_ERP weiter
// (Standard: der Muster-Server unter entwicklung/, Port 8765).
const erp = process.env.SDT_ERP || "http://localhost:8765";
const weiter = { target: erp, changeOrigin: true, headers: { "X-SDT-Oberflaeche": "1" } };

export default defineConfig({
	plugins: [vue()],
	// Eigene Dateien unter /_sdt, denn /assets gehört ERPNext (Video, Bilder).
	build: { assetsDir: "_sdt" },
	server: {
		port: 5173,
		proxy: {
			"/api": weiter,
			"/assets": weiter,
			"/files": weiter,
			"/private/files": weiter,
			"/einrichtung": weiter,
		},
	},
});
