// Muster-Server zum Entwickeln ohne ERPNext: beantwortet die wenigen API-Aufrufe
// der Oberfläche mit Musterdaten (Dachdecker und Massage, aus den echten Branchenpaketen).
//   npm run dev:muster   (Port 8765)   und daneben   npm run dev
// Anmelden: chef@musterdach.example oder lena@massage-sommer.example, Passwort „muster“.
// Bilder und Video kommen aus einem Checkout von sdt-app (SDT_APP=../sdt-app).
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";

const hier = dirname(fileURLToPath(import.meta.url));
const sitzungen = JSON.parse(readFileSync(join(hier, "muster-sitzungen.json"), "utf8"));
const sdtApp = process.env.SDT_APP || join(hier, "..", "..", "sdt-app");
const oeffentlich = join(sdtApp, "apps", "sdt", "sdt", "public");
const ueber = sitzungen.dachdecker.ueber;
const typen = { ".svg": "image/svg+xml", ".png": "image/png", ".mp4": "video/mp4", ".css": "text/css", ".js": "text/javascript" };

function json(res, status, daten, kopf = {}) {
	res.writeHead(status, { "Content-Type": "application/json", ...kopf });
	res.end(JSON.stringify(daten));
}

function datei(res, pfad) {
	if (!existsSync(pfad)) return json(res, 404, { exc_type: "DoesNotExistError" });
	res.writeHead(200, { "Content-Type": typen[extname(pfad)] || "application/octet-stream" });
	res.end(readFileSync(pfad));
}

function wer(req) {
	const m = /muster=(\w+)/.exec(req.headers.cookie || "");
	return m && sitzungen[m[1]] ? m[1] : null;
}

createServer((req, res) => {
	const url = new URL(req.url, "http://x");
	let body = "";
	req.on("data", (c) => (body += c));
	req.on("end", () => {
		const p = url.pathname;
		if (p === "/api/method/sdt.oberflaeche.sitzung") {
			const k = wer(req);
			return json(res, 200, { message: k ? sitzungen[k] : { angemeldet: false, ueber } });
		}
		if (p === "/api/method/login") {
			const { usr, pwd } = JSON.parse(body || "{}");
			const k = Object.keys(sitzungen).find((x) => sitzungen[x].benutzer.email === usr);
			if (!k || pwd !== "muster") return json(res, 401, { message: "Invalid login credentials", exc_type: "AuthenticationError" });
			return json(res, 200, { message: "Logged In" }, { "Set-Cookie": `muster=${k}; Path=/; HttpOnly; SameSite=Lax` });
		}
		if (p === "/api/method/logout") {
			if (req.headers["x-frappe-csrf-token"] !== "muster" && wer(req)) return json(res, 400, { exc_type: "CSRFTokenError" });
			return json(res, 200, { message: null }, { "Set-Cookie": "muster=; Path=/; Max-Age=0" });
		}
		if (p.startsWith("/assets/sdt/")) return datei(res, join(oeffentlich, p.slice("/assets/sdt/".length)));
		if (p.startsWith("/files/")) return datei(res, join(oeffentlich, "img", p.slice("/files/".length)));
		json(res, 404, { exc_type: "DoesNotExistError", exception: "Muster-Server: " + p });
	});
}).listen(8765, () => console.log("Muster-Server läuft auf http://localhost:8765"));
