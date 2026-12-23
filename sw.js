/* Macht die App installierbar, startet sie ohne Internet und nimmt geteilte Dateien an. */
const V = "finanzplaner-20", DATEIEN = ["./", "index.html", "style.css", "app.js", "rechnen.js", "regeln.js", "auslesen.js", "schutz.js", "firebase.js", "schrift.woff2", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(DATEIEN.map((u) => new Request(u, { cache: "reload" }))))); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V && x !== "fp-geteilt").map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
async function geteilt(req) {
  try {
    const L = (await req.formData()).getAll("dateien").filter((f) => f && f.size && f.size < 2e7).slice(0, 10);
    await caches.delete("fp-geteilt"); const c = await caches.open("fp-geteilt");
    await Promise.all(L.map((f, i) => c.put("geteilt-" + i, new Response(f, { headers: { "x-name": encodeURIComponent(f.name || "Auszug.csv"), "content-type": f.type || "", "x-zeit": String(Date.now()) } }))));
  } catch (e) { /* App zeigt dann nichts an */ }
  return Response.redirect("./?geteilt=1", 303);
}
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (u.origin !== location.origin) return;
  if (e.request.method === "POST" && u.pathname.endsWith("/teilen")) { e.respondWith(geteilt(e.request)); return; }
  if (e.request.method !== "GET" || u.pathname.endsWith("/kurse.json")) return;
  /* Grosse Dateien (Texterkennung, Steuertarife) gehören fest zur Version und werden nur einmal geladen. */
  if (/\/(tesseract[a-z-]*|pdf|pdf-worker|steuern)\.js$|steuerdaten\.json$|\.traineddata\.gz$/.test(u.pathname)) { e.respondWith(caches.open(V).then(async (c) => (await c.match(e.request.url)) || fetch(e.request).then((r) => { if (r.ok) c.put(e.request.url, r.clone()); return r; }))); return; }
  /* Zuerst das Netz, damit neue Versionen sofort ankommen. Ohne Netz die gespeicherte Kopie. */
  e.respondWith(fetch(e.request).then((r) => { if (r.ok && !u.search) { const k = r.clone(); caches.open(V).then((c) => c.put(e.request, k)); } return r; }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === "navigate" ? caches.match("index.html") : Response.error())));
});
