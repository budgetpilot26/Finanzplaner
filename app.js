/* APP: Bildschirm und Bedienung.
   Alle Texte werden als Text eingesetzt, nie als HTML. So kann ein manipulierter Kontoauszug keinen Code einschleusen. */
import "./schutz.js";
import { starten } from "./firebase.js";
import * as R from "./rechnen.js";
import { textLesen, auswerten, eintragen } from "./auslesen.js";
import { einordnen, schluessel, csvZeilen, spalten, buchungen, istKreditkarte, entziffern, betrag } from "./regeln.js";

/* Diese Angaben sind nicht geheim. Geschützt wird über Anmeldung und Datenbankregeln. */
const FB = starten({
  apiKey: "AIzaSyApm_qGr0MC00JMIEZATQLYvDyX7ZubW7Q",
  authDomain: "finanzplaner-da1de.firebaseapp.com",
  projectId: "finanzplaner-da1de"
});
const KURSE = ["https://raw.githubusercontent.com/budgetpilot26/Finanzplaner/HEAD/kurse.json", "kurse.json"];

const STANDARD = { v: 1, konten: [], lohn: [], kon: { lohn: "", ein: "" }, einmal: [], ziele: [], regeln: {}, verlauf: {}, max3a: { max: 7258, neben: 0 }, annahmen: { r: 5, jahre: 10, teuerung: 0 },
  budgets: [
    ["wohnen", "Wohnen", [["miete", "Miete"], ["neben", "Strom, Internet, Serafe"]]],
    ["haushalt", "Haushalt und Essen", [["essen", "Lebensmittel"], ["resto", "Restaurant und Take-away"], ["heim", "Möbel und Haushalt"]]],
    ["auto", "Auto", [["tank", "Tanken und Laden"], ["autofix", "Service, Steuern, Parkieren"]]],
    ["gesund", "Gesundheit", [["kk", "Krankenkasse"], ["arzt", "Arzt und Apotheke"]]],
    ["freizeit", "Freizeit, Kleider, Ferien", [["frei", "Freizeit"], ["kleid", "Kleider und Pflege"], ["ferien", "Ferien"]]],
    ["abos", "Handy, Abos, Diverses", [["handy", "Handy und Abos"], ["oev", "ÖV und Taxi"], ["hund", "Hund"], ["divers", "Diverses"]]],
    ["versich", "Versicherungen", [["vers", "Versicherungen"]]],
    ["steuern", "Steuern (aus der Reserve)", [["steuer", "Steuern"]], 1]
  ].map(([id, n, subs, reserve]) => ({ id, n, soll: [], nb: 0, reserve: reserve || 0, subs: subs.map(([i, m]) => ({ id: i, n: m })) })) };

/* ---------- Zustand ---------- */
let S = null, T = {}, K = { stand: "", inst: {} }, uid = null, ende = null, uhr = null, kurseGeladen = false;
const offeneTx = new Set();
const U = { seite: "start", m: R.monat(), zeit: 0, offen: new Set(), extra: 0, filter: "", such: "", zu: lese("fp_zu") === "1" };
function lese(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function merke(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* privates Fenster */ } }

/* ---------- Bausteine ---------- */
const NS = "http://www.w3.org/2000/svg";
/* Verborgene Beträge: Die echten Ziffern werden ersetzt und dann verschwommen gezeigt. So lässt sich auch aus einem Bildschirmfoto nichts zurückrechnen. */
const VON = "\ue000", BIS = "\ue001", tarn = (t) => VON + t.replace(/\d/g, (d, i) => "4827395160"[i % 10]) + BIS, offenZ = (t) => (U.zu ? tarn(t) : t);
const ohne = (t) => t.replace(/\ue000[^\ue001]*\ue001/g, "verborgen");
function anhaengen(e, t) {
  if (!t.includes(VON)) { e.append(document.createTextNode(t)); return; }
  if (e.namespaceURI === NS) { e.append(document.createTextNode(t.replace(/[\ue000\ue001]/g, ""))); e.classList.add("blur"); return; }
  t.split(/(\ue000[^\ue001]*\ue001)/).forEach((x) => { if (!x) return; if (x[0] !== VON) { e.append(document.createTextNode(x)); return; } const b = document.createElement("bdi"); b.className = "blur"; b.setAttribute("aria-hidden", "true"); b.textContent = x.slice(1, -1); e.append(b); });
}
function schreib(e, t) { e.replaceChildren(); if (e.namespaceURI === NS) e.classList.remove("blur"); anhaengen(e, t); }
function setzen(e, p, kinder) {
  Object.entries(p || {}).forEach(([k, v]) => {
    if (v === null || v === undefined || v === false) return;
    if (k === "class") e.setAttribute("class", v);
    else if (k === "css") Object.entries(v).forEach(([a, b]) => e.style.setProperty(a, b));
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (["value", "checked", "disabled", "open", "selected", "multiple"].includes(k)) e[k] = v;
    else e.setAttribute(k, v === true ? "" : ohne(String(v)));
  });
  kinder.flat(9).forEach((c) => { if (c !== null && c !== undefined && c !== false && c !== "") { if (c.nodeType) e.append(c); else anhaengen(e, String(c)); } });
  return e;
}
const el = (t, p, ...c) => setzen(document.createElement(t), p, c);
const sv = (t, p, ...c) => setzen(document.createElementNS(NS, t), p, c);
const $ = (id) => document.getElementById(id);

const zf = (n, d) => new Intl.NumberFormat("de-CH", { minimumFractionDigits: d, maximumFractionDigits: d }).format(Math.abs(n) < .5 * 10 ** -d ? 0 : n);
const F = (n) => offenZ(zf(n, 0));
const F2 = (n) => offenZ(zf(n, 2));
const V = (n, f = F) => (n >= .5 ? "+" : "") + f(n);
const P = (n, d = 1) => zf(n, d) + " %";
const VP = (n, d = 1) => (n >= .5 * 10 ** -d ? "+" : "") + P(n, d);
const MO = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const mName = (m) => MO[+m.slice(5) - 1] + " " + m.slice(0, 4);
const mKurz = (m) => MO[+m.slice(5) - 1].slice(0, 3);
const tName = (d) => +d.slice(8) + ". " + MO[+d.slice(5, 7) - 1] + (d.slice(0, 4) === R.tag().slice(0, 4) ? "" : " " + d.slice(0, 4));
const neuId = (p) => p + Array.from(crypto.getRandomValues(new Uint8Array(6)), (x) => x.toString(36)).join("").slice(0, 9);
const farbe = (a) => "var(--s" + (a.f === null || a.f === undefined ? 8 : a.f) + ")";
const konto = (id) => S.konten.find((a) => a.id === id);
const lesbar = (n) => (n === null || n === undefined ? "" : String(R.rund(n)));

function hinweis(t) { const e = $("hinweis"); e.textContent = t; e.classList.add("an"); clearTimeout(hinweis.u); hinweis.u = setTimeout(() => e.classList.remove("an"), 4200); }
const knopf = (t, f, art) => el("button", { type: "button", class: "k " + (art || ""), onclick: f }, t);
const feld = (t, e, hilfe) => el("label", { class: "feld" }, el("span", {}, t), e, hilfe && el("small", {}, hilfe));
const ein = (p) => el("input", Object.assign({ type: "text", autocomplete: "off", maxlength: 90 }, p));
const zahlEin = (v, p) => ein(Object.assign({ inputmode: "decimal", value: v === null ? "" : lesbar(v), class: "zahl", maxlength: 16 }, p));
const wahl = (L, v, p) => el("select", p, L.map(([a, b]) => el("option", { value: a, selected: a === v }, b)));
const lies = (e, leer = 0) => { const v = betrag(e.value); return isNaN(v) ? leer : v; };
const teil = (titel, breite, rechts, ...c) => el("section", { class: "p " + breite }, titel && el("div", { class: "ph" }, el("h2", {}, titel), rechts && el("div", { class: "pr" }, rechts)), el("div", { class: "pb" }, c));
const vz = (n) => (n > 0 ? "gut" : n < 0 ? "schlecht" : "");
const segmente = (L, v, f) => el("div", { class: "seg" }, L.map(([a, t]) => el("button", { type: "button", "aria-pressed": String(a === v), onclick: () => f(a) }, t)));
const istAnlage = (a) => !!R.ARTEN[a.art].anlage;
const anlagen = () => S.konten.filter(istAnlage);
const zeile = (l, r, p) => el(p && p.onclick ? "button" : "div", Object.assign({ class: "z", type: p && p.onclick ? "button" : null }, p), el("span", { class: "zl" }, l), el("span", { class: "zr" }, r));
const punkt = (a) => el("i", { class: "punkt", css: { background: typeof a === "string" ? a : farbe(a) } });
const kopf = (...L) => el("div", { class: "kpis" }, L.filter(Boolean).map(([n, w, u, k]) => el("div", { class: "kpi" }, el("span", {}, n), el("b", { class: k || "" }, w), u ? el("small", { class: k || "" }, u) : null)));
/* Fenster, das sich über die Seite legt */
function blatt(titel, inhalt, ...aktionen) {
  const d = el("dialog", { "aria-label": titel }, el("div", { class: "bk" }, el("h2", {}, titel), el("button", { type: "button", class: "zu", "aria-label": "Schliessen", onclick: () => d.close() }, "×")), el("div", { class: "bi" }, inhalt), aktionen.length ? el("div", { class: "ba" }, aktionen) : null);
  d.addEventListener("close", () => { d.remove(); if (wartend && !offenHaupt && !offeneTx.size) { const w = wartend; wartend = null; datenDa(...w); } else wartend = null; });
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
  document.body.append(d); d.showModal(); return d;
}
const zu = () => document.querySelectorAll("dialog").forEach((d) => d.close());
function frage(titel, text, ja, f) { const d = blatt(titel, el("p", {}, text), knopf(ja, () => { d.close(); f(); }, "rot"), knopf("Abbrechen", () => d.close(), "leise")); }
function herunterladen(name, text) { const u = URL.createObjectURL(new Blob([text], { type: "application/json" })), a = el("a", { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); }

/* ---------- Speichern ---------- */
let offenHaupt = false;
function sichern(...monate) { if (!monate.length) offenHaupt = true; if (R.standMerken(S)) offenHaupt = true; R.bewegungen(S, T); monate.forEach((m) => offeneTx.add(m)); clearTimeout(uhr); uhr = setTimeout(schreiben, 300); malen(); steuerAuffrischen(); }
const beides = (...m) => { sichern(...m); offenHaupt = true; };
function schreiben() {
  if (!uid || !S) return; const L = [];
  if (offenHaupt) { offenHaupt = false; L.push(FB.schreiben(uid, "neu", JSON.parse(JSON.stringify(S)))); }
  offeneTx.forEach((m) => { L.push(T[m] && T[m].length ? FB.schreiben(uid, "tx-" + m, { tx: T[m] }) : FB.loeschen(uid, "tx-" + m)); }); offeneTx.clear();
  Promise.all(L).then(() => band("")).catch((e) => band(e && e.code === "permission-denied" ? "Speichern abgelehnt. Prüfe die Datenbankregeln in Firebase (Anleitung Schritt 3)." : "Speichern hat nicht geklappt. Prüfe deine Internetverbindung."));
}
function band(t) { const b = $("band"); b.textContent = t; b.hidden = !t; }
/* Bestehende Daten für diese Version ergänzen: neue Kategorien, feste Farben, Startdatum, ganze Anteile. */
function vorbereiten() {
  if (!S) return; const M = new Set(); let neu = R.farbenVergeben(S); if (R.standMerken(S)) neu = true; R.bewegungen(S, T);
  if (R.kategorienErgaenzen(S)) { neu = true; const subs = R.subsVon(S); Object.keys(T).forEach((m) => T[m].forEach((x) => { if (x.m) return; const c = einordnen(x.t, x.b, S.regeln, subs); if (R.ELTERN[c] === x.c) { x.c = c; M.add(m); } })); }
  if (!S.v16 && Object.keys(K.inst).length) {
    anlagen().forEach((a) => { a.pos.forEach((p) => { if (!p.seit) p.seit = a.art !== "s3a" && R.posWert(p, K) > 0 && p.d > S.start ? p.d : S.start; }); R.ganzeAnteile(a, K); });
    S.v16 = 1; neu = true;
  }
  if (neu || M.size) { offenHaupt = true; M.forEach((m) => offeneTx.add(m)); clearTimeout(uhr); uhr = setTimeout(schreiben, 800); }
}
/* Fällige Umbuchungen und Daueraufträge. Nur mit frischen Daten vom Server, damit zwei Geräte sich nicht in die Quere kommen. */
let vomServer = false, probleme = [];
function faelligBuchen() {
  if (!S || !kurseGeladen || !vomServer || !navigator.onLine || offenHaupt || document.querySelector("dialog")) return;
  R.bewegungen(S, T); const x = R.faellig(S, K); probleme = x.P; if (x.neu) { sichern(); if (x.L.length) hinweis(x.L.length === 1 ? "Verbucht: " + (x.L[0].n || "Umbuchung") : x.L.length + " Umbuchungen verbucht."); } else if (x.P.length) malen();
}
/* ---------- Diagramme ---------- */
function diagramm(hoehe, malt) {
  const box = el("div", { class: "dia" }); let w0 = 0;
  new ResizeObserver(() => { const w = Math.round(box.clientWidth); if (w && w !== w0) { w0 = w; box.replaceChildren(malt(w, hoehe)); } }).observe(box);
  return box;
}
const kurzZahl = (n) => offenZ(n >= 1e6 ? zf(n / 1e6, n % 1e6 ? 1 : 0) + " Mio." : n >= 1e4 ? zf(n / 1e3, 0) + "k" : zf(n, 0));
function finger(svg, w, n, zeigen) {
  const f = (e) => { const r = svg.getBoundingClientRect(); zeigen(Math.max(0, Math.min(n - 1, Math.round((e.clientX - r.left) / w * (n - 1))))); };
  svg.addEventListener("pointermove", f); svg.addEventListener("pointerdown", f); svg.addEventListener("pointerleave", () => zeigen(null));
}
const RAND = 54;
function stufenAchse(a, b, n) { const roh = (b - a) / n || 1, z = 10 ** Math.floor(Math.log10(roh)), s = [1, 2, 2.5, 5, 10].find((q) => q * z >= roh) * z, L = []; for (let v = Math.ceil(a / s) * s; v <= b + s * 1e-6; v += s) L.push(+v.toFixed(8)); return L; }
/* Schichten: jedes Konto ist eine Schicht, die Farben sind in der ganzen App gleich. */
function schichten(p, anzeige) {
  const Z = p.konten.map((a, i) => ({ a, r: p.reihen[i] })).filter((x) => R.ARTEN[x.a.art].zaehlt && Math.max(...x.r) > 1), n = p.monate.length, max = Math.max(...p.total, 1) * 1.05;
  return diagramm(innerWidth >= 1000 ? 440 : 260, (w, h) => {
    const pw = w - RAND, u = h - 22, X = (i) => i / (n - 1) * pw, Y = (v) => u - v / max * (u - 8), svg = sv("svg", { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: "img", "aria-label": "Vermögen bis " + p.monate[n - 1].slice(0, 4) });
    stufenAchse(0, max, 5).forEach((v) => svg.append(sv("line", { x1: 0, x2: pw, y1: Y(v), y2: Y(v), class: "gitter" }), sv("text", { x: pw + 8, y: Y(v) + 4, class: "skala" }, kurzZahl(v))));
    const st = n > 120 ? 6 : n > 60 ? 3 : 1, idx = []; for (let i = 0; i < n; i += st) idx.push(i); if (idx[idx.length - 1] !== n - 1) idx.push(n - 1);
    let unten = Array(n).fill(0);
    Z.forEach((x) => { const oben = unten.map((v, i) => v + Math.max(x.r[i], 0)); svg.append(sv("path", { class: "schicht", d: "M" + idx.map((i) => X(i).toFixed(1) + " " + Y(oben[i]).toFixed(1)).join("L") + "L" + idx.slice().reverse().map((i) => X(i).toFixed(1) + " " + Y(unten[i]).toFixed(1)).join("L") + "Z", css: { fill: farbe(x.a) } })); unten = oben; });
    const j0 = +p.monate[0].slice(0, 4), j1 = +p.monate[n - 1].slice(0, 4), s = Math.max(1, Math.ceil((j1 - j0) / Math.max(3, Math.floor(pw / 80))));
    for (let j = j0 + s; j <= j1; j += s) { const i = p.monate.indexOf(j + "-01"); if (i > 0 && X(i) < pw - 14 && X(i) > 14) svg.append(sv("text", { x: X(i), y: h - 5, class: "unten" }, j)); }
    const strich = sv("line", { y1: 0, y2: u, class: "strich" }); svg.append(strich);
    finger(svg, pw, n, (i) => { strich.setAttribute("x1", X(i ?? n - 1)); strich.setAttribute("x2", X(i ?? n - 1)); strich.classList.toggle("an", i !== null); anzeige(i ?? n - 1); });
    return svg;
  });
}
/* Kursverlauf wie in einer Handelsplattform: Skala rechts, Fadenkreuz, grün über und rot unter dem Startwert. */
function linie(L, anzeige, o = {}) {
  const wert = o.wert || ((x) => x.w), txt = o.text || F, W = L.map(wert), n = L.length, basis = o.basis ?? W[0], a0 = Math.min(...W, basis), b0 = Math.max(...W, basis), pad = (b0 - a0) * .1 || Math.abs(b0) * .02 || 1, a = a0 - pad, b = b0 + pad, voll = b - a < 12000 && !o.skala, ein0 = (v) => (o.skala ? o.skala(v) : voll ? F(v) : kurzZahl(v)), art = o.neutral ? "neutral" : W[n - 1] >= basis ? "auf" : "ab";
  return diagramm(o.hoehe || 240, (w, h) => {
    const pw = w - RAND, u = h - 22, X = (i) => (n > 1 ? i / (n - 1) * pw : pw / 2), Y = (v) => 4 + (u - 4) * (1 - (v - a) / (b - a)), pf = L.map((x, i) => X(i).toFixed(1) + " " + Y(W[i]).toFixed(1)).join("L"), svg = sv("svg", { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: "img", class: "kurs " + art, "aria-label": "Verlauf vom " + tName(L[0].t) + " bis " + tName(L[n - 1].t) });
    stufenAchse(a, b, h > 200 ? 5 : 3).forEach((v) => svg.append(sv("line", { x1: 0, x2: pw, y1: Y(v), y2: Y(v), class: "gitter" }), Math.abs(Y(v) - Y(W[n - 1])) < 15 ? "" : sv("text", { x: pw + 8, y: Y(v) + 4, class: "skala" }, ein0(v))));
    svg.append(sv("path", { d: "M" + pf + `L${X(n - 1)} ${u}L${X(0)} ${u}Z`, class: "fuell" }), sv("line", { x1: 0, x2: pw, y1: Y(basis), y2: Y(basis), class: "basis" }), sv("path", { d: "M" + pf, class: "linie" }));
    const m = Math.max(1, Math.min(n - 1, Math.floor(pw / 110))); for (let q = 0; q <= m; q++) { const i = Math.round(q / m * (n - 1)); svg.append(sv("text", { x: X(i), y: h - 5, class: "unten" + (q === 0 ? " l" : q === m ? " r" : "") }, +L[i].t.slice(8) + "." + +L[i].t.slice(5, 7) + ".")); }
    const sx = sv("line", { y1: 0, y2: u, class: "strich" }), sy = sv("line", { x1: 0, x2: pw, class: "strich" }), kr = sv("circle", { r: 4, class: "kreis" }), re = sv("rect", { x: pw + 2, width: RAND - 2, height: 18, rx: 2, class: "marke" }), rt = sv("text", { x: pw + 6, class: "markentext" }); svg.append(sx, sy, kr, re, rt);
    const z = (i) => { const j = i ?? n - 1, y = Y(W[j]); [sx, sy].forEach((e) => e.classList.toggle("an", i !== null)); sx.setAttribute("x1", X(j)); sx.setAttribute("x2", X(j)); sy.setAttribute("y1", y); sy.setAttribute("y2", y); kr.setAttribute("cx", X(j)); kr.setAttribute("cy", y); re.setAttribute("y", y - 9); rt.setAttribute("y", y + 4); schreib(rt, o.skala ? o.skala(W[j]) : txt(W[j])); if (anzeige) anzeige(i); };
    finger(svg, pw, n, z); z(null); return svg;
  });
}
/* Mehrere Konten als einzelne Linien in ihrer Farbe. */
function mehrlinien(L, konten, anzeige, hoehe) {
  const n = L.length, W = L.flatMap((x) => x.je), a = Math.min(0, ...W), b = Math.max(...W, 1) * 1.08;
  return diagramm(hoehe, (w, h) => {
    const pw = w - RAND, u = h - 22, X = (i) => (n > 1 ? i / (n - 1) * pw : pw / 2), Y = (v) => 4 + (u - 4) * (1 - (v - a) / (b - a)), svg = sv("svg", { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: "img", class: "kurs", "aria-label": "Verlauf von " + konten.map((x) => x.n).join(", ") });
    stufenAchse(a, b, h > 200 ? 5 : 3).forEach((v) => svg.append(sv("line", { x1: 0, x2: pw, y1: Y(v), y2: Y(v), class: "gitter" }), sv("text", { x: pw + 8, y: Y(v) + 4, class: "skala" }, b < 12000 ? F(v) : kurzZahl(v))));
    konten.forEach((k, q) => svg.append(sv("path", { d: "M" + L.map((x, i) => X(i).toFixed(1) + " " + Y(x.je[q]).toFixed(1)).join("L"), class: "linie", css: { stroke: farbe(k) } })));
    const m = Math.max(1, Math.min(n - 1, Math.floor(pw / 110))); for (let q = 0; q <= m; q++) { const i = Math.round(q / m * (n - 1)); svg.append(sv("text", { x: X(i), y: h - 5, class: "unten" + (q === 0 ? " l" : q === m ? " r" : "") }, +L[i].t.slice(8) + "." + +L[i].t.slice(5, 7) + ".")); }
    const sx = sv("line", { y1: 0, y2: u, class: "strich" }); svg.append(sx); const z = (i) => { sx.classList.toggle("an", i !== null); sx.setAttribute("x1", X(i ?? n - 1)); sx.setAttribute("x2", X(i ?? n - 1)); anzeige(i); };
    finger(svg, pw, n, z); z(null); return svg;
  });
}
function funke(p) {
  const x = p.k && K.inst[p.k]; if (!x) return el("span", { class: "funke" });
  const c = x.c.slice(-30), a = Math.min(...c), b = Math.max(...c), w = 84, h = 24;
  return el("span", { class: "funke" }, sv("svg", { viewBox: `0 0 ${w} ${h}`, width: w, height: h, class: "kurs " + (c[c.length - 1] >= c[0] ? "auf" : "ab"), "aria-hidden": "true" }, sv("path", { class: "linie", d: "M" + c.map((v, i) => (i / Math.max(c.length - 1, 1) * w).toFixed(1) + " " + (2 + (h - 4) * (1 - (v - a) / (b - a || 1))).toFixed(1)).join("L") })));
}
/* Kreisdiagramm mit Legende. L = [{ n, w, f }] */
function torte(L, mitte) {
  const t = L.reduce((s, x) => s + x.w, 0) || 1, r = 60, C = 2 * Math.PI * r, m1 = el("b", {}), m2 = el("span", {}), S0 = [], Z = [], zeig = (i) => { schreib(m1, i === null ? F(t) : P(L[i].w / t * 100)); m2.textContent = i === null ? mitte : L[i].n; [...S0, ...Z].forEach((e) => e.classList.toggle("matt", i !== null && +e.dataset.i !== i)); };
  let o = 0; const svg = sv("svg", { viewBox: "0 0 160 160", role: "img", "aria-label": L.map((x) => x.n + " " + P(x.w / t * 100, 0)).join(", ") });
  L.forEach((x, i) => { const l = x.w / t * C, g = L.length > 1 ? Math.min(2, l * .4) : 0, c = sv("circle", { cx: 80, cy: 80, r, "data-i": i, class: "stueck", "stroke-dasharray": (l - g).toFixed(2) + " " + (C - l + g).toFixed(2), "stroke-dashoffset": (-o).toFixed(2), transform: "rotate(-90 80 80)", css: { stroke: x.f }, onpointerenter: () => zeig(i), onpointerleave: () => zeig(null) }); o += l; S0.push(c); svg.append(c); });
  L.forEach((x, i) => Z.push(el("div", { class: "lz", "data-i": i, onpointerenter: () => zeig(i), onpointerleave: () => zeig(null) }, punkt(x.f), el("span", { class: "ln" }, x.n), el("b", {}, P(x.w / t * 100)), el("span", { class: "lw" }, F(x.w)))));
  zeig(null); return el("div", { class: "torte" }, el("div", { class: "ring" }, svg, el("div", { class: "rm" }, m1, m2)), el("div", { class: "leg" }, Z));
}
function saeulen(M, waehlen) {
  const max = Math.max(...M.map((x) => Math.max(x.ist, x.soll)), 1);
  return diagramm(150, (w, h) => {
    const u = h - 22, bw = w / M.length, svg = sv("svg", { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: "group", "aria-label": "Ausgaben pro Monat" });
    M.forEach((x, i) => {
      const br = Math.min(bw * .62, 34), hh = Math.max(x.ist, 0) / max * (u - 18), y = u - hh, x0 = i * bw + (bw - br) / 2, sy = u - x.soll / max * (u - 18);
      svg.append(sv("g", { class: "saeule" + (x.m === U.m ? " an" : "") + (x.soll && x.ist > x.soll ? " ueber" : ""), tabindex: 0, role: "button", "aria-label": mName(x.m) + ": " + F(x.ist) + " von " + F(x.soll), onclick: () => waehlen(x.m), onkeydown: (e) => { if (e.key === "Enter") waehlen(x.m); } },
        sv("rect", { x: i * bw, y: 0, width: bw, height: h, class: "treff" }), hh > 0 ? sv("rect", { x: x0, y, width: br, height: hh, rx: Math.min(3, hh / 2), class: "balken" }) : null,
        x.soll ? sv("line", { x1: x0 - 3, x2: x0 + br + 3, y1: sy, y2: sy, class: "sollstrich" }) : null, sv("text", { x: i * bw + bw / 2, y: h - 5, class: "unten" }, mKurz(x.m))));
    });
    return svg;
  });
}

/* ---------- Seite: Übersicht ---------- */
function sStart() {
  if (!S.konten.length) return [teil("Noch keine Konten", "b12", null, el("p", {}, "Lade dein Finanzprofil oder lege dein erstes Konto an."), el("div", { class: "kn" }, profilKnopf(), knopf("Konto anlegen", () => kontoBearb(null), "leise")))];
  const v = R.vermoegen(S, K), z = v.zeilen.filter((x) => R.ARTEN[x.a.art].zaehlt), res = v.zeilen.filter((x) => !R.ARTEN[x.a.art].zaehlt), jetzt = R.monat(), b = R.monatsbild(S, T[jetzt] || [], jetzt), alle = anlagen().flatMap((a) => a.pos), hte = R.heute(alle, K), inv = anlagen().reduce((s, a) => s + R.kontoWert(a, K), 0);
  const TW = R.tageswerte(z.map((x) => x.a), K, [R.mPlus(jetzt, -1) + "-20", S.start].sort().pop(), S.start), an0 = TW.filter((x) => x.t < jetzt).pop() || TW[0], anf = an0 && an0.t, diff = an0 && anf !== R.tag() ? v.total - an0.w : null;
  const vor = R.mPlus(jetzt, -1), alt = S.konten.filter((a) => !istAnlage(a)).map((a) => a.d).sort()[0], aufg = [];
  if (Object.keys(T).length && !(T[vor] || []).length) aufg.push(["Kontoauszug " + MO[+vor.slice(5) - 1] + " fehlt noch", "Einlesen", importStart]);
  if (alt && alt < jetzt + "-01") aufg.push(["Kontostände zuletzt am " + tName(alt) + " eingetragen", "Aktualisieren", kontoStaende]);
  probleme.filter((x) => S.einmal.includes(x.e) && R.steht_aus(x.e)).slice(0, 3).forEach((x) => aufg.push([(x.e.n || "Umbuchung") + " vom " + tName(x.e.d) + ": " + x.f, "Ansehen", () => umbuchung(x.e)]));
  S.einmal.filter((e) => R.steht_aus(e) && !e.auto && (e.d ? e.d <= R.tag() : e.m <= jetzt)).slice(0, 3).forEach((e) => aufg.push([(e.n || "Vorgang") + (e.d ? " ist fällig" : " hat noch kein genaues Datum"), "Öffnen", () => umbuchung(e)]));
  if (z.some((x) => x.w < -.5)) aufg.push(["Ein Kontostand ist negativ", "Prüfen", kontoStaende]);
  const pr = b.soll > 0 ? b.ist / b.soll * 100 : 0;
  const kz = (x, unter) => el("button", { type: "button", class: "z", onclick: () => kontoBearb(x.a) }, el("span", { class: "zl" }, punkt(x.a), el("span", {}, x.a.n, el("small", {}, unter))), el("span", { class: "zr" }, F(x.w), x.t ? el("small", { class: vz(x.t) }, V(x.t)) : null));
  return [aufg.length ? el("div", { class: "aufgaben" }, aufg.map(([t, k, f]) => el("div", {}, el("span", {}, t), knopf(k, f, "klein")))) : null,
    kopf(["Gesamtvermögen", F(v.total), diff !== null ? V(diff) + " seit " + tName(anf) : "CHF"], ["Investiert", F(inv), v.total > 0 ? P(inv / v.total * 100, 0) + " des Vermögens" : null], ["Anlagen am letzten Handelstag", V(hte), inv > 0 ? VP(hte / (inv - hte) * 100, 2) : null, vz(hte)], ["Ausgaben im " + MO[+jetzt.slice(5) - 1], F(b.ist), b.soll ? "von " + F(b.soll) + " Budget" : "kein Budget"]),
    el("div", { class: "raster" },
      vermoegenTeil(v),
      teil("Konten", "b4", knopf("Hinzufügen", () => kontoBearb(null), "mini"), z.map((x) => { x.t = istAnlage(x.a) ? R.heute(x.a.pos, K) : 0; return kz(x, istAnlage(x.a) ? dauerText(x.a) : standText(x.a)); }), res.map((x) => kz(x, "Nicht mitgezählt, gehört dem Steueramt")), el("div", { class: "kn" }, knopf("Umbuchen", () => umbuchung(null), "leise klein"), knopf("Alle Stände aktualisieren", kontoStaende, "leise klein"))),
      inv > 0 ? verteilungTeil("b4") : null,
      teil("Ausgaben im " + MO[+jetzt.slice(5) - 1], "b4", knopf("Öffnen", () => geh("ausgaben"), "mini"), el("div", { class: "paar" }, el("b", {}, F(b.ist)), el("span", {}, b.soll ? "von " + F(b.soll) : "noch kein Budget")), balken(pr), b.B.filter((x) => x.ist > 0 && !x.b.reserve).sort((x, y) => y.ist - x.ist).slice(0, 5).map((x) => zeile(x.b.n, F(x.ist)))),
      steuerTeil("b4"))];
}
const standText = (a) => { const x = R.seither(a); return "Stand " + tName(a.d) + (Math.abs(x) >= .5 ? ", seither " + V(x) : ""); };
/* Vermögen an jedem Tag. Über die Knöpfe wählst du, welche Konten mitzählen. */
function vermoegenTeil(v) {
  const alle = S.konten.filter((a) => Math.abs(R.kontoWert(a, K)) > .005 || (a.h || []).some((x) => x.b) || istAnlage(a)), std = alle.filter((a) => R.ARTEN[a.art].zaehlt), wahl0 = U.wahl && alle.filter((a) => U.wahl.has(a.id)), A = wahl0 && wahl0.length ? wahl0 : std, einzeln = U.einzeln && A.length > 1, istStd = A.length === std.length && A.every((a) => std.includes(a));
  const d = new Date(), z = U.vzeit || 0; if (z === 30) d.setMonth(d.getMonth() - 1); else if (z === 90) d.setMonth(d.getMonth() - 3); else if (z === 365) d.setFullYear(d.getFullYear() - 1);
  const L = R.tageswerte(A, K, z ? R.tag(d) : S.start, S.start), les = el("p", { class: "les" }), h = innerWidth >= 1000 ? 360 : 210, erst = A.filter((a) => !istAnlage(a) && a.h && a.h.length && a.h[0].d > S.start).map((a) => a.h[0].d).sort().pop(), lang = (n) => S.start < R.tag(new Date(Date.now() - n * 864e5));
  const zeig = (i) => { const x = L[i ?? L.length - 1], dif = x.w - L[0].w; les.replaceChildren(el("b", {}, F(x.w)), el("span", {}, i === null || i === undefined ? (istStd ? "Gesamtvermögen heute" : A.length === 1 ? A[0].n + " heute" : A.length + " Konten heute") : tName(x.t)), i === null && L.length > 1 ? el("span", { class: vz(Math.round(dif)) }, V(dif) + " seit " + tName(L[0].t)) : "", ...(einzeln ? A.map((a, q) => el("span", { class: "lk" }, punkt(a), a.n + " " , el("em", {}, F(x.je[q])))) : [])); };
  const klick = (a) => { const s = new Set(istStd && !U.wahl ? [] : A.map((x) => x.id)); if (s.has(a.id)) s.delete(a.id); else s.add(a.id); U.wahl = s.size ? s : null; malen(); };
  if (L.length) zeig(null);
  return teil("Vermögen", "b8", [segmente([[0, "Summe"], [1, "Einzeln"]], U.einzeln ? 1 : 0, (x) => { U.einzeln = x; malen(); }), segmente([[30, "1 M."]].concat(lang(92) ? [[90, "3 M."]] : [], lang(366) ? [[365, "1 J."]] : [], [[0, "Alles"]]), z, (x) => { U.vzeit = x; malen(); })],
    el("div", { class: "chips", role: "group", "aria-label": "Konten wählen" }, el("button", { type: "button", "aria-pressed": String(istStd && !U.wahl), onclick: () => { U.wahl = null; malen(); } }, "Gesamt"), alle.map((a) => el("button", { type: "button", "aria-pressed": String(!!U.wahl && A.includes(a)), onclick: () => klick(a) }, punkt(a), a.n))),
    L.length > 1 ? [les, einzeln ? mehrlinien(L, A, zeig, h) : linie(L, zeig, { neutral: 1, hoehe: h })] : el("p", { class: "leise" }, "Der Verlauf erscheint ab dem zweiten Tag."),
    erst ? el("p", { class: "leise" }, "Vor dem " + tName(erst) + " rechnet die App den Kontostand mit deinen Buchungen zurück, soweit sie erfasst sind. Unter «Alle Stände aktualisieren» kannst du frühere Stände nachtragen.") : null);
}
/* Zeigt, wie viel Geld für die Steuern auf der Seite liegen sollte. */
function steuerTeil(breite) {
  const t = S.steuer, x = R.ruecklage(S, T), a = S.konten.find((k) => k.art === "steuer");
  if (!(t.b > 0)) return teil("Steuerrücklage", breite, null, el("p", { class: "leise" }, "Gib deinen Wohnort ein. Die App berechnet deine Steuern und zeigt, wie viel du jeden Monat zur Seite legen solltest."), el("div", { class: "kn" }, knopf("Einrichten", steuerBearb, "leise klein")));
  return teil("Steuerrücklage", breite, knopf("Bearbeiten", steuerBearb, "mini"),
    el("div", { class: "paar" }, el("b", {}, F(x.proMonat)), el("span", {}, "pro Monat zur Seite legen")), balken(x.soll > 0 ? x.da / x.soll * 100 : 0),
    zeile(el("span", {}, "Steuern im Jahr " + t.j, el("small", {}, t.auto ? "Berechnet nach Wohnort, Einkommen und Vermögen" : "Selbst eingetragen")), F(t.b)), x.bezahlt > 0 ? zeile("Davon schon bezahlt", F(x.bezahlt)) : null, zeile(el("span", {}, "Sollte heute zur Seite liegen", el("small", {}, x.n ? x.n + " von 12 Monaten" : "Beginnt im Januar " + t.j)), F(x.soll)),
    zeile(a ? "Liegt auf " + a.n : "Zur Seite gelegt", F(x.da)), x.fehlt > .5 ? zeile("Fehlt noch", el("span", { class: "schlecht" }, F(x.fehlt))) : x.da > 0 ? zeile("Genug auf der Seite", el("span", { class: "gut" }, V(-x.fehlt))) : null);
}
/* Steuerrechner: Tarife aller Gemeinden, geladen erst bei Bedarf. Gerechnet wird nur auf diesem Gerät. */
const TARIFJAHR = 2026; let steuerMod = null;
function steuerLaden() { return steuerMod = steuerMod || (async () => { const [M, r] = await Promise.all([import("./steuern.js"), fetch("steuerdaten.json")]); if (!r.ok) throw 0; M.setzen(await r.json()); return { M, orte: M.orte(TARIFJAHR) }; })().catch((e) => { steuerMod = null; throw e; }); }
async function steuerRechnen(t, a3) {
  const { M, orte } = await steuerLaden(), o = orte.find((x) => x.id === t.ort); if (!o) return null;
  const b = R.steuerBasis(S, K, t, T); if (a3 !== undefined) b.a3 = a3; const m = t.ziv === "m", ab = (e) => ({ pillar3a: e > 0 ? Math.floor(Math.min(b.a3, 7258)) : 0, travelExpenses: e > 0 ? t.fahrt : 0, mealCosts: e > 0 ? t.essen : 0, otherDeductions: t.abz });
  const x = await M.rechnen({ calculationType: "incomeAndWealth", relationship: m ? "m" : "s", locationId: o.id, cantonId: o.kid, year: TARIFJAHR, children: 0, fortune: b.verm, persons: [{ age: 30, confession: t.konf, incomeType: "net", income: b.eink, deductions: ab(b.eink) }].concat(m ? [{ age: 30, confession: t.konf, incomeType: "net", income: t.eink2, deductions: {} }] : []) });
  return { o, b, total: Math.round(x.taxesTotalNet), L: [["Bund", x.taxesIncomeBund], ["Kanton " + o.k, x.taxesIncomeCanton], ["Gemeinde " + o.n, x.taxesIncomeCity], ["Kirche", x.taxesIncomeChurch + x.taxesFortuneChurch], ["Vermögenssteuer", x.taxesFortuneCanton + x.taxesFortuneCity], ["Personalsteuer", x.taxesPersonnel]].filter((q) => q[1] >= .5), steuerbar: x.details.taxableIncomeCanton, vsteuerbar: x.details.taxableFortuneCanton };
}
/* Bei automatischer Berechnung folgt der Betrag deinem Lohn, deinen Konten und der Säule 3a. */
async function steuerAuffrischen() { if (!S || !S.steuer.auto || !S.steuer.ort) return; try { const t = S.steuer, x = await steuerRechnen(t); if (x && S && S.steuer === t && x.total !== t.b) { t.b = x.total; if (!document.querySelector("dialog")) malen(); } } catch (e) { /* ohne Netz bleibt der letzte Betrag stehen */ } }
/* Säule 3a: Einzahlungen im Jahr und was sie an Steuern sparen. */
let spar3a = { key: "", x: null };
function saeule3aTeil(breite) {
  const m = R.monat(), jetzt = +m.slice(0, 4), j = U.j3a || (+m.slice(5) > 10 ? jetzt + 1 : jetzt), a3 = R.plan3a(S, String(j)), max = a3.max, s = Math.min(a3.s, max), t = { ...S.steuer, j }, box = el("div", {}); if (!S.konten.some((a) => a.art === "s3a")) return null;
  const zeig = (x) => { if (x === "warte") return box.replaceChildren(el("p", { class: "leise" }, "Steuerersparnis wird berechnet")); if (!x) return box.replaceChildren(el("p", { class: "leise" }, "Für " + j + " kennt die App deinen Lohn noch nicht. Lies einen Kontoauszug ein oder trage unter «Steuerrücklage» das Jahreseinkommen ein."));
    box.replaceChildren(el("div", { class: "paar" }, el("b", { class: "gut" }, F(x.ohne - x.mit)), el("span", {}, "weniger Steuern im Jahr " + j)), zeile("Steuern ohne Säule 3a", F(x.ohne)), zeile("Steuern mit Säule 3a", F(x.mit)), zeile(el("span", {}, "Kostet dich unter dem Strich", el("small", {}, "Einzahlung minus Steuerersparnis")), F(s - (x.ohne - x.mit))), ...(x.voll !== null && max - s > 1 ? [zeile(el("span", {}, "Mit dem Maximum sparst du zusätzlich", el("small", {}, "wenn du noch " + F(max - s) + " einzahlst")), el("span", { class: "gut" }, F(x.mit - x.voll)))] : []), el("p", { class: "leise" }, "Geschätzt für " + (x.o.n + ", " + x.o.k) + " mit den Tarifen " + TARIFJAHR + ". Beim Bezug wird das Geld getrennt und tiefer besteuert.")); };
  if (!t.ort) box.append(el("p", { class: "leise" }, "Gib bei der Steuerrücklage deinen Wohnort ein. Dann siehst du hier, wie viel Steuern du sparst."), el("div", { class: "kn" }, knopf("Wohnort eingeben", steuerBearb, "leise klein")));
  else { const b = R.steuerBasis(S, K, t, T), key = JSON.stringify([t, b.eink, Math.round(b.verm / 100), s, max]); if (!(b.eink > 0)) zeig(null); else if (spar3a.key === key) zeig(spar3a.x); else { zeig("warte"); (async () => { try { const [o, x, v] = [await steuerRechnen(t, 0), await steuerRechnen(t, s), max - s > 1 ? await steuerRechnen(t, max) : null]; if (!o) return zeig(null); spar3a = { key, x: { ohne: o.total, mit: x.total, voll: v && v.total, o: o.o } }; zeig(spar3a.x); } catch (e) { box.replaceChildren(el("p", { class: "leise" }, "Die Steuerersparnis konnte nicht berechnet werden. Prüfe die Internetverbindung.")); } })(); } }
  return teil("Säule 3a", breite, [segmente([[jetzt, String(jetzt)], [jetzt + 1, String(jetzt + 1)]], j, (x) => { U.j3a = x; malen(); }), knopf("Bearbeiten", max3a, "mini")], el("div", { class: "paar" }, el("b", {}, F(a3.s)), el("span", {}, "von " + F(max) + " eingeplant")), balken(max ? a3.s / max * 100 : 0), el("p", { class: a3.s > max + 1 ? "schlecht" : "leise" }, a3.s > max + 1 ? F2(a3.s - max) + " über dem Maximum. Zu viel Einbezahltes bringt keinen Abzug." : a3.s < max - 1 ? F(max - a3.s) + " wären noch möglich" : "Maximum genau ausgeschöpft"), box);
}
const einfach = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
function steuerBearb() {
  const t = S.steuer, jetzt = +R.monat().slice(0, 4), a = S.konten.find((k) => k.art === "steuer"); let auto = t.b > 0 && !t.auto ? 0 : 1, ort = t.ort, erg = null, lauf = 0, u = null, orte = [];
  const j = wahl([jetzt - 1, jetzt, jetzt + 1].map((x) => [String(x), String(x)]), String(t.b ? t.j : R.lohnFuer(S, T, R.monat()) > 0 ? jetzt : jetzt + 1)), b = zahlEin(t.b || null, { placeholder: "z. B. 9000" });
  const og = ein({ placeholder: "Gemeinde suchen", autocomplete: "off" }), ol = el("div", { class: "orte" }), ziv = wahl([["s", "Alleinstehend oder Konkubinat"], ["m", "Verheiratet"]], t.ziv), konf = wahl([["other", "Keine oder andere"], ["roman", "Römisch-katholisch"], ["protestant", "Reformiert"], ["christ", "Christkatholisch"]], t.konf);
  const eink = zahlEin(t.eink, {}), eink2 = zahlEin(t.eink2 || null, { placeholder: "0" }), verm = zahlEin(t.verm || null, { placeholder: "0" }), fahrt = zahlEin(t.fahrt || null, { placeholder: "0" }), essen = zahlEin(t.essen || null, { placeholder: "0" }), abz = zahlEin(t.abz || null, { placeholder: "0" }), f2 = feld("Nettoeinkommen der zweiten Person pro Jahr", eink2), vh = el("small", {}), out = el("div", { class: "datei", "aria-live": "polite" }), da = el("input", { type: "checkbox" }), dl = el("label", { class: "haken" }, da, el("span", {}, a ? "Dauerauftrag auf «" + a.n + "» daran anpassen" : "")); dl.hidden = !a;
  const lese0 = () => ({ b: auto ? (erg ? erg.total : 0) : Math.max(0, lies(b)), j: +j.value, auto, ort, konf: konf.value, ziv: ziv.value, eink: eink.value.trim() ? Math.max(0, lies(eink)) : null, eink2: Math.max(0, lies(eink2)), verm: lies(verm), fahrt: Math.max(0, lies(fahrt)), essen: Math.max(0, lies(essen)), abz: Math.max(0, lies(abz)) });
  const zeig = (...c) => out.replaceChildren(...c.flat().filter(Boolean));
  const rechne = () => { const q = lese0(), n = ++lauf, g = R.steuerBasis(S, K, q, T); f2.hidden = ziv.value !== "m"; eink.placeholder = zf(g.lohn, 0); schreib(vh, "Deine Konten ohne Säule 3a (" + F(g.konten) + ") zählt die App schon mit. Trage hier zum Beispiel das Auto ein, Schulden mit Minus."); erg = null; clearTimeout(u);
    if (!ort) return zeig(el("p", { class: "leise" }, "Wähle deinen Wohnort.")); if (!(g.eink > 0) && !(g.verm > 0)) return zeig(el("p", { class: "leise" }, "Für " + q.j + " kennt die App deinen Lohn noch nicht. Trage das Einkommen ein."));
    u = setTimeout(async () => { try { const x = await steuerRechnen(q); if (n !== lauf) return; erg = x; if (!x) return zeig(el("p", { class: "schlecht" }, "Diese Gemeinde fehlt in den Tarifen.")); zeig(el("div", { class: "paar" }, el("b", {}, F(x.total)), el("span", {}, "pro Jahr, " + F(x.total / 12) + " pro Monat")), x.L.map(([k, v]) => zeile(k, F(v))), el("small", {}, "Steuerbares Einkommen im Kanton " + F(x.steuerbar) + ", steuerbares Vermögen " + F(x.vsteuerbar) + (x.b.a3 > 0 ? ", Säule 3a " + F(x.b.a3) + " abgezogen" : "") + ".")); } catch (e) { if (n === lauf) zeig(el("p", { class: "schlecht" }, "Die Berechnung hat nicht geklappt. Prüfe die Angaben und die Internetverbindung.")); } }, 250); };
  const suche = () => { const q = einfach(og.value.trim()); if (!q) return ol.replaceChildren(); const L = orte.filter((x) => einfach(x.n).includes(q)).sort((x, y) => (einfach(y.n).startsWith(q) - einfach(x.n).startsWith(q)) || x.n.length - y.n.length).slice(0, 6); ol.replaceChildren(...(L.length ? L.map((x) => el("button", { type: "button", onclick: () => { ort = x.id; og.value = x.n + ", " + x.k; ol.replaceChildren(); rechne(); } }, x.n + ", " + x.k)) : [el("p", { class: "leise" }, "Keine Gemeinde gefunden. Gib den Namen der politischen Gemeinde ein.")])); };
  og.addEventListener("input", () => { ort = 0; suche(); rechne(); }); [j, ziv, konf, eink, eink2, verm, fahrt, essen, abz].forEach((e) => e.addEventListener("input", rechne));
  const A = el("div", {}, feld("Wohnort", og), ol, feld("Zivilstand", ziv), feld("Konfession", konf), feld("Nettoeinkommen pro Jahr in CHF", eink, "Leer lassen, dann nimmt die App den Lohn aus deinen Kontoauszügen und rechnet ihn aufs Jahr hoch. Mit 13. Monatslohn oder Bonus trägst du das Total ein."), f2, feld("Weiteres Vermögen in CHF", verm), vh, el("details", {}, el("summary", {}, "Abzüge"), feld("Arbeitsweg pro Jahr", fahrt), feld("Auswärtige Verpflegung pro Jahr", essen), feld("Weitere Abzüge pro Jahr", abz), el("p", { class: "leise" }, "Berufspauschale, Versicherungen und deine geplanten Einzahlungen in die Säule 3a sind schon berücksichtigt.")), out, el("p", { class: "leise" }, "Schätzung mit den Tarifen " + TARIFJAHR + ", ohne Kinder. Zinsen und Dividenden sind nicht enthalten. Verbindlich ist nur die Veranlagung.")), H = el("div", {}, feld("Erwartete Steuern pro Jahr in CHF", b, "Zum Beispiel aus deiner letzten Veranlagung."));
  const sg = el("div", {}), art = () => { sg.replaceChildren(segmente([[1, "Berechnen"], [0, "Selbst eintragen"]], auto, (x) => { auto = x; art(); })); A.hidden = !auto; H.hidden = !!auto; if (auto && !orte.length) { zeig(el("p", { class: "leise" }, "Tarife werden geladen")); steuerLaden().then((x) => { orte = x.orte; const o = orte.find((y) => y.id === ort); if (o && !og.value) og.value = o.n + ", " + o.k; else if (og.value) suche(); rechne(); }).catch(() => zeig(el("p", { class: "schlecht" }, "Die Tarife konnten nicht geladen werden. Prüfe die Internetverbindung."))); } }; art();
  const D = blatt("Steuerrücklage", [sg, feld("Steuerjahr", j), A, H, dl, el("p", { class: "leise" }, "Buchungen in der Kategorie Steuern ab Januar des Steuerjahrs zählen als bezahlt.")], knopf("Speichern", () => {
    if (auto && !erg) return hinweis(ort ? "Warte kurz, bis das Ergebnis erscheint." : "Wähle zuerst deinen Wohnort."); S.steuer = lese0(); if (a && da.checked && S.steuer.b > 0) { const ab = [R.mPlus(R.monat(), 1), j.value + "-01"].sort().pop(); a.plan = R.stufeSetzen((a.plan || []).filter((x) => x.ab < ab), ab, Math.ceil(S.steuer.b / 12)); } D.close(); sichern(); hinweis("Steuerrücklage gespeichert.");
  }));
}
function verteilungTeil(breite) {
  const w = U.vert || "konto", L = R.verteilung(S, K, w).map((x) => w === "konto" ? { n: (konto(x.k) || {}).n, w: x.w, f: farbe(konto(x.k)) } : w === "gruppe" ? { n: R.GRUPPEN[x.k][0], w: x.w, f: "var(--s" + R.GRUPPEN[x.k][1] + ")" } : { n: R.LAENDER[x.k][0], w: x.w, f: "var(--s" + R.LAENDER[x.k][1] + ")" });
  return teil("Investiert in", breite, segmente([["konto", "Wo"], ["gruppe", "Was"], ["land", "Land"]], w, (x) => { U.vert = x; malen(); }), L.length ? torte(L, "Investiert") : el("p", { class: "leise" }, "Noch nichts investiert."), w !== "konto" && L.length ? el("p", { class: "leise" }, "Bei Fonds geschätzt nach dem Index.") : null);
}
const balken = (pr) => el("div", { class: "bal" + (pr > 100.5 ? " ueber" : "") }, el("i", { css: { width: Math.min(100, Math.max(0, pr)) + "%" } }));
const profilKnopf = () => dateiKnopf("Finanzprofil laden", ".json,application/json", profilLaden);
function dateiKnopf(t, accept, f, art, mehrere) { const i = el("input", { type: "file", accept, multiple: !!mehrere, class: "versteckt", tabindex: -1, "aria-hidden": "true", onchange: () => { const L = [...i.files]; i.value = ""; if (L.length) f(L); } }); return [i, knopf(t, () => i.click(), art)]; }

/* ---------- Seite: Ausgaben ---------- */
function sAusgaben() {
  const m = U.m, tx = T[m] || [], b = R.monatsbild(S, tx, m), jetzt = R.monat(), ende0 = m > R.mPlus(jetzt, -11) && m <= jetzt ? jetzt : m, anz = innerWidth >= 1000 ? 12 : 6, M = Array.from({ length: anz }, (_, i) => { const q = R.mPlus(ende0, i - anz + 1), x = R.monatsbild(S, T[q] || [], q); return { m: q, ist: x.ist, soll: x.soll }; }).filter((x) => x.m >= S.start.slice(0, 7) || x.ist);
  b.lohn = R.lohnFuer(S, T, m); const ohneKonto = S.konten.length && !S.budgets.some((x) => x.konto) && !S.kon.lohn;
  const wechsel = (n) => { U.m = R.mPlus(m, n); malen(); }, unk = tx.filter((x) => !istBekannt(x.c)), spar = S.konten.reduce((s, a) => s + Math.max(R.stufe(a.plan, m), 0), 0), einn = tx.some((x) => x.c === "lohn") ? b.ein : R.rund(b.ein + b.lohn), frei = einn - b.ist - spar, max = Math.max(...b.B.flatMap((x) => x.b.subs.map((s) => b.sub[s.id] || 0)), 1);
  const TL = b.B.filter((x) => x.ist > 0 && !x.b.reserve).map((x) => ({ n: x.b.n, w: x.ist, f: "var(--s" + (S.budgets.indexOf(x.b) % 8) + ")" })).sort((x, y) => y.w - x.w); if (b.unklar > 0) TL.push({ n: "Noch nicht zugeordnet", w: b.unklar, f: "var(--s8)" });
  const waehle = (id) => { U.filter = U.filter === id ? "" : id; malen(); if (U.filter && innerWidth < 1000) document.querySelector(".buch").scrollIntoView({ behavior: "smooth" }); };
  const name = (c) => { const q = R.subsVon(S)[c]; return q ? q.subs.find((s) => s.id === c).n : { umb: "Umbuchung", ein: "Einnahme", lohn: "Lohn" }[c] || "Nicht zugeordnet"; };
  const such = ein({ placeholder: "Suchen", value: U.such || "", "aria-label": "Buchungen suchen", class: "such", oninput: (e) => { U.such = e.target.value; fuelle(); } }), liste = el("div", { class: "tab buchungen" });
  const fuelle = () => { const q = (U.such || "").toLowerCase(), L = tx.filter((x) => (!U.filter || x.c === U.filter || (U.filter === "unk" && !istBekannt(x.c))) && (!q || (x.t + " " + name(x.c)).toLowerCase().includes(q))).sort((x, y) => y.d.localeCompare(x.d)); liste.replaceChildren(...L.slice(0, 400).map((x) => el("button", { type: "button", class: "bz", onclick: () => txBearb(x) }, el("span", { class: "bd" }, +x.d.slice(8) + "." + +x.d.slice(5, 7) + "."), el("span", { class: "bt" }, x.t), el("span", { class: "bk0" + (istBekannt(x.c) ? "" : " offen") }, name(x.c)), el("b", { class: x.b > 0 ? "gut" : "" }, F2(x.b))))); if (!L.length) liste.append(el("p", { class: "leise" }, tx.length ? "Keine passende Buchung." : "In diesem Monat gibt es noch keine Buchungen.")); }; fuelle();
  return [el("div", { class: "werkzeug" }, el("div", { class: "wechsel" }, el("button", { type: "button", "aria-label": "Monat zurück", onclick: () => wechsel(-1) }, "‹"), el("b", {}, mName(m)), el("button", { type: "button", "aria-label": "Monat vor", onclick: () => wechsel(1) }, "›")), el("div", { class: "kn" }, dateiKnopf("Auszug einlesen (CSV)", ".csv,.txt,text/csv,text/plain", importLesen, "", true), knopf("Von Hand erfassen", () => txBearb(null), "leise"))),
    unk.length ? el("div", { class: "aufgaben" }, el("div", {}, el("span", {}, unk.length === 1 ? "1 Buchung ist noch nicht zugeordnet" : unk.length + " Buchungen sind noch nicht zugeordnet"), knopf("Zuordnen", () => zuordnen(m), "klein"))) : null,
    ohneKonto ? el("div", { class: "aufgaben" }, el("div", {}, el("span", {}, "Lege fest, von welchem Konto die Ausgaben abgehen. Dann führt die App den Kontostand selbst nach."), knopf("Konten wählen", kontenZuordnen, "klein"))) : null,
    kopf(["Ausgegeben", F(b.ist), b.soll ? P(b.ist / b.soll * 100, 0) + " des Budgets" : "CHF"], ["Budget übrig", b.soll ? F(b.soll - b.ist) : "–", b.soll ? "von " + F(b.soll) : "kein Budget festgelegt", b.soll ? (b.soll >= b.ist ? "gut" : "schlecht") : ""], ["Einnahmen" + (einn > b.ein ? " (Lohn erwartet)" : ""), F(einn), spar ? F(spar) + " davon sparen geplant" : null], ["Bleibt frei", einn > b.ein || tx.some((x) => x.c === "lohn") ? F(frei) : "–", "nach Ausgaben und Sparen", einn > b.ein || tx.some((x) => x.c === "lohn") ? vz(Math.round(frei)) : ""]),
    el("div", { class: "raster" },
      teil("Budgets und Kategorien", "b8", [knopf("Konten", kontenZuordnen, "mini"), knopf("Budget hinzufügen", () => budgetBearb(null), "mini")], el("div", { class: "tab bliste" }, b.B.map((x) => { const q = R.rund(x.soll - x.ist), offen = U.offen.has(x.b.id), S1 = x.b.subs.filter((s) => offen || b.sub[s.id] || s.l);
        return el("div", { class: "bg" }, el("div", { class: "bgk" }, punkt("var(--s" + (S.budgets.indexOf(x.b) % 8) + ")"), el("b", {}, x.b.n), el("span", { class: "bgz" }, el("b", {}, F(x.ist)), x.soll ? " / " + F(x.soll) : ""), el("button", { type: "button", class: "ed", onclick: () => budgetBearb(x.b) }, "Bearbeiten")),
          x.b.reserve ? null : balken(x.soll ? x.ist / x.soll * 100 : 0), el("p", { class: "leise" }, x.b.reserve ? "Zählt nicht zum Monatsbudget" : x.soll ? (q >= 0 ? F(q) + " übrig" : F(-q) + " über Budget") + (x.nb ? ", " + F(x.nb) + " Wertverlust nicht mitgerechnet" : "") : "Kein Budget festgelegt", konto(x.b.konto) ? ". Von " + konto(x.b.konto).n : ""),
          S1.map((s) => { const v = b.sub[s.id] || 0; return el("button", { type: "button", class: "sk" + (U.filter === s.id ? " an" : ""), onclick: () => waehle(s.id) }, el("span", { class: "skn" }, s.n), el("span", { class: "skb" }, el("i", { class: s.l && v > s.l ? "ueber" : "", css: { width: Math.max(0, Math.min(100, v / (s.l || max) * 100)) + "%" } })), el("span", { class: "skz" }, F(v), s.l ? el("small", {}, " / " + F(s.l)) : null)); }),
          x.b.subs.length > 1 && (x.b.subs.length > S1.length || offen) ? el("button", { type: "button", class: "text", onclick: () => { if (offen) U.offen.delete(x.b.id); else U.offen.add(x.b.id); malen(); } }, offen ? "Leere Kategorien ausblenden" : "Alle " + x.b.subs.length + " Kategorien zeigen") : null); }))),
      el("div", { class: "stapel b4" }, TL.length ? teil("Wohin das Geld geht", "", null, torte(TL, "Ausgegeben")) : null, teil("Monate im Vergleich", "", null, saeulen(M, (q) => { U.m = q; malen(); }), el("p", { class: "leise" }, "Der Strich zeigt das Budget. Tippe auf einen Monat, um ihn zu öffnen."))),
      teil("Buchungen", "b12 buch", U.filter ? knopf(name(U.filter) + " ×", () => { U.filter = ""; malen(); }, "mini") : null, such, liste))];
}
/* Von welchem Konto gehen Ausgaben ab, wohin kommen Einnahmen? Alles auf einen Blick. */
const kontoWahl = (v, leer = "Kein Konto") => wahl([["", leer]].concat(S.konten.filter((a) => !istAnlage(a)).map((a) => [a.id, a.n])), v || "");
const kontoHilfe = "Es zählen Buchungen nach dem Tag, an dem du den Kontostand zuletzt bestätigt hast. Umbuchungen aus dem Kontoauszug zählen nicht, die erfasst du in der App.";
function kontenZuordnen() {
  if (!S.konten.some((a) => !istAnlage(a))) return hinweis("Lege zuerst ein Bankkonto an.");
  const l = kontoWahl(S.kon.lohn), e = kontoWahl(S.kon.ein), Z = S.budgets.map((b) => ({ b, w: kontoWahl(b.konto) })), alle = kontoWahl("", "Bitte wählen"); alle.addEventListener("change", () => { if (alle.value) Z.forEach((z) => { if (!z.b.reserve) z.w.value = alle.value; }); });
  const D = blatt("Konten zuordnen", [el("p", {}, "Die App zieht deine Ausgaben vom gewählten Konto ab und schreibt Einnahmen gut."), el("fieldset", {}, el("legend", {}, "Einnahmen gehen auf"), feld("Lohn", l), feld("Andere Einnahmen", e)), el("fieldset", {}, el("legend", {}, "Ausgaben gehen ab von"), feld("Für alle Budgets", alle), Z.map((z) => el("label", { class: "stand breit" }, el("span", {}, z.b.n), z.w))), el("p", { class: "leise" }, kontoHilfe + " Fehlt dein Lohnkonto, füge es auf der Übersicht unter «Konten» hinzu.")], knopf("Speichern", () => { S.kon = { lohn: l.value, ein: e.value }; Z.forEach((z) => { z.b.konto = z.w.value; }); D.close(); sichern(); hinweis("Konten zugeordnet."); }));
}
const istBekannt = (c) => ["lohn", "ein", "umb"].includes(c) || !!R.subsVon(S)[c];
function katWahl(v, positiv, leer) {
  const g = (n, L) => el("optgroup", { label: n }, L.map(([a, t]) => el("option", { value: a, selected: a === v }, t)));
  const E = g("Kein Kauf", [["ein", "Einnahme"], ["lohn", "Lohn"], ["umb", "Umbuchung oder Sparen"]]);
  return el("select", {}, leer && el("option", { value: "unk", selected: v === "unk" }, "Bitte wählen"), positiv ? E : null, S.budgets.map((b) => g(b.n, b.subs.map((s) => [s.id, s.n]))), positiv ? null : E);
}
function txBearb(x) {
  const neu = !x, b = zahlEin(x ? Math.abs(x.b) : null, { placeholder: "0.00" }), d = el("input", { type: "date", value: x ? x.d : U.m === R.monat() ? R.tag() : U.m + "-01" }), t = ein({ value: x ? x.t : "" }), pos = x ? x.b > 0 : false, k = katWahl(x ? x.c : "", pos, neu || !istBekannt(x.c));
  const alle = el("input", { type: "checkbox", checked: true }), key = x ? schluessel(x.t) : "";
  const D = blatt(neu ? "Ausgabe erfassen" : "Buchung", [neu || x.m ? [feld("Betrag", b), feld("Datum", d), feld("Text", t)] : [el("p", { class: "gb" }, F2(x.b)), el("p", {}, x.t), el("p", { class: "leise" }, tName(x.d))], feld("Kategorie", k), neu || !key ? null : el("label", { class: "haken" }, alle, el("span", {}, "Für alle Buchungen von «" + key + "» merken"))],
    knopf("Speichern", () => {
      if (neu || x.m) { const w = lies(b), dd = d.value; if (!(w > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(dd)) return hinweis("Trage Betrag und Datum ein."); const inc = ["ein", "lohn"].includes(k.value), y = { i: x ? x.i : neuId("h"), d: dd, b: inc || (pos && !neu) ? w : -w, t: t.value.trim() || "Von Hand erfasst", c: k.value, m: 1, z: Date.now() }, M = new Set([dd.slice(0, 7)]); if (x) { const a = x.d.slice(0, 7); T[a] = T[a].filter((q) => q.i !== x.i); M.add(a); } (T[dd.slice(0, 7)] = T[dd.slice(0, 7)] || []).push(y); U.m = dd.slice(0, 7); D.close(); sichern(...M); return hinweis("Gespeichert."); }
      const M = new Set([x.d.slice(0, 7)]); x.c = k.value; let n = 1;
      if (alle.checked && key && k.value !== "unk") { S.regeln[key] = k.value; Object.keys(T).forEach((m) => T[m].forEach((q) => { if (q !== x && !q.m && (q.b > 0) === pos && schluessel(q.t) === key && q.c !== k.value) { q.c = k.value; n++; M.add(m); } })); }
      D.close(); beides(...M); hinweis(n > 1 ? n + " Buchungen zugeordnet." : "Zugeordnet.");
    }), neu ? null : knopf("Löschen", () => { D.close(); const m = x.d.slice(0, 7); T[m] = T[m].filter((q) => q.i !== x.i); sichern(m); hinweis("Buchung gelöscht."); }, "leise rotschrift"));
}
/* Unklare Händler gebündelt zuordnen */
function buendel(L) { const o = new Map(); L.forEach((x) => { const k = schluessel(x.t) + (x.b > 0 ? "+" : "-"); if (!o.has(k)) o.set(k, []); o.get(k).push(x); }); return [...o.values()].sort((a, b) => Math.abs(b.reduce((s, x) => s + x.b, 0)) - Math.abs(a.reduce((s, x) => s + x.b, 0))); }
const buendelFelder = (G) => G.map((g) => { const k = katWahl("unk", g[0].b > 0, true); return { g, k, e: el("div", { class: "unklar" }, zeile(el("span", {}, g[0].t, el("small", {}, g.length > 1 ? g.length + " Buchungen" : tName(g[0].d))), F2(g.reduce((s, x) => s + x.b, 0))), k) }; });
const uebernehmen = (B) => B.forEach(({ g, k }) => { if (k.value === "unk") return; g.forEach((x) => { x.c = k.value; }); const s = schluessel(g[0].t); if (s) S.regeln[s] = k.value; });
function zuordnen(m) {
  const B = buendelFelder(buendel((T[m] || []).filter((x) => !istBekannt(x.c))));
  const D = blatt("Buchungen zuordnen", [el("p", {}, "Die App merkt sich deine Wahl für das nächste Mal."), B.map((x) => x.e)], knopf("Speichern", () => { uebernehmen(B); D.close(); beides(m); hinweis("Zuordnung gespeichert."); }));
}

/* ---------- CSV einlesen ---------- */
function importStart() { const D = blatt("Auszug einlesen", [el("p", {}, "Wähle die CSV-Dateien von Bank und Kreditkarte. Du kannst mehrere auf einmal nehmen."), el("p", { class: "leise" }, "Die Dateien werden nur auf diesem Gerät gelesen. Konto- und Kartennummern entfernt die App vor dem Speichern.")], dateiKnopf("Dateien wählen", ".csv,.txt,text/csv,text/plain", (L) => { D.close(); importLesen(L); }, "", true)); }
async function importLesen(dateien) {
  const D = [];
  for (const f of dateien.slice(0, 10)) {
    if (f.size > 5e6) { hinweis(f.name + " ist zu gross."); continue; }
    try { const Z = csvZeilen(entziffern(await f.arrayBuffer())), sp = spalten(Z); D.push({ n: String(f.name || "Auszug").slice(0, 60), Z, sp, karte: istKreditkarte(Z, sp) }); } catch (e) { hinweis("Die Datei konnte nicht gelesen werden."); }
  }
  if (D.length) importZeigen(D);
}
function importZeigen(D) {
  const inhalt = el("div", {}), ok = knopf("Übernehmen", () => {}, ""); let B = [], neu = [];
  const d = blatt("Auszug prüfen", inhalt, ok, knopf("Abbrechen", () => d.close(), "leise"));
  const rechne = () => {
    const subs = R.subsVon(S), da = new Set(); Object.values(T).forEach((L) => L.forEach((x) => da.add(x.i))); let doppelt = 0; neu = [];
    D.forEach((f) => { f.L = buchungen(f.Z, f.sp, f.karte); f.L.forEach((x) => { if (da.has(x.i)) { doppelt++; return; } da.add(x.i); x.c = einordnen(x.t, x.b, S.regeln, subs); x.m = 0; if (x.b > 0 && x.c === "ein" && (f.karte || (x.b >= 2000 && !S.regeln[schluessel(x.t)]))) x.c = "unk"; neu.push(x); }); });
    const zahl = (f) => neu.filter(f).length, unk = neu.filter((x) => x.c === "unk"); B = buendelFelder(buendel(unk));
    inhalt.replaceChildren(...[
      D.map((f) => el("div", { class: "datei" }, el("b", {}, f.n), el("small", {}, f.L.length ? f.L.length + " Buchungen" : "Keine Buchungen gefunden. Ordne die Spalten zu."),
        f.sp.aus < 0 ? el("div", { class: "seg" }, [[false, "Bankkonto"], [true, "Kreditkarte"]].map(([v, t]) => el("button", { type: "button", "aria-pressed": String(f.karte === v), onclick: () => { f.karte = v; rechne(); } }, t))) : null,
        !f.L.length || f.auf ? spaltenWahl(f, rechne) : el("button", { type: "button", class: "text", onclick: () => { f.auf = 1; rechne(); } }, "Spalten anpassen"))),
      neu.length ? el("div", { class: "bilanz" }, zeile("Ausgaben, automatisch zugeordnet", String(zahl((x) => !["unk", "umb", "ein", "lohn"].includes(x.c)))), zahl((x) => ["ein", "lohn"].includes(x.c)) ? zeile("Einnahmen", String(zahl((x) => ["ein", "lohn"].includes(x.c)))) : null, zahl((x) => x.c === "umb") ? zeile("Umbuchungen, zählen nicht", String(zahl((x) => x.c === "umb"))) : null, doppelt ? zeile("Schon vorhanden, übersprungen", String(doppelt)) : null, unk.length ? zeile("Noch unklar", String(unk.length)) : null) : doppelt ? el("p", {}, "Alle " + doppelt + " Buchungen sind schon vorhanden.") : null,
      B.length ? [el("h3", {}, "Wozu gehören diese?"), el("p", { class: "leise" }, "Du kannst das auch später machen. Die App merkt sich deine Wahl. Deinen Lohn wählst du einmal als «Lohn», danach erkennt ihn die App selbst."), B.map((x) => x.e)] : null].flat(9).filter(Boolean));
    ok.disabled = !neu.length; ok.textContent = neu.length ? neu.length + " Buchungen übernehmen" : "Nichts zu übernehmen";
  };
  ok.addEventListener("click", () => { if (!neu.length) return; uebernehmen(B); const M = new Set(); neu.forEach((x) => { const m = x.d.slice(0, 7); (T[m] = T[m] || []).push({ i: x.i, d: x.d, b: x.b, t: x.t, c: x.c, m: 0 }); M.add(m); }); U.m = [...M].sort().pop(); U.seite = "ausgaben"; const n = neu.length; neu = []; d.close(); beides(...M); scrollTo(0, 0); hinweis(n + " Buchungen übernommen."); });
  rechne();
}
function spaltenWahl(f, neu) {
  const H = [["-1", "Keine"]].concat(f.sp.H.map((h, i) => [String(i), h || "Spalte " + (i + 1)])), w = (t, v, g) => feld(t, wahl(H, String(v), { onchange: (e) => { g(+e.target.value); f.auf = 1; neu(); } }));
  return el("div", { class: "raster" }, w("Datum", f.sp.d, (v) => { f.sp.d = v; }), w("Text", f.sp.t.length ? f.sp.t[0] : -1, (v) => { f.sp.t = v < 0 ? [] : [v]; }), w("Betrag", f.sp.a, (v) => { f.sp.a = v; f.sp.aus = f.sp.ein = -1; }));
}
/* Geteilte Dateien, die niemand abholt, nicht auf dem Gerät liegen lassen. */
async function geteiltesAufraeumen() { try { const c = await caches.open("fp-geteilt"); for (const r of await c.keys()) { const a = await c.match(r); if (!(Date.now() - +(a.headers.get("x-zeit") || 0) < 6e5)) await c.delete(r); } } catch (e) { /* nichts da */ } }
async function geteiltes() {
  if (!new URLSearchParams(location.search).has("geteilt")) return; history.replaceState(null, "", "./");
  try { const c = await caches.open("fp-geteilt"), L = []; for (const r of await c.keys()) { const a = await c.match(r); L.push(new File([await a.blob()], decodeURIComponent(a.headers.get("x-name") || "Auszug.csv"), { type: a.headers.get("content-type") || "" })); } await caches.delete("fp-geteilt"); const bild = L.filter((f) => /^image\/|pdf$/.test(f.type) || /\.(pdf|png|jpe?g|webp)$/i.test(f.name)), csv = L.filter((f) => !bild.includes(f)); if (!L.length) return; const los = () => { if (bild.length) { U.seite = "portfolio"; malen(); auszugLesen(bild); } else importLesen(csv); };
    /* Nachfragen, denn auch eine fremde Webseite könnte versuchen, der App eine Datei unterzuschieben. */
    const D = blatt("Geteilte Datei öffnen?", [L.map((f) => el("p", { class: "gb klein" }, String(f.name).slice(0, 80))), el("p", { class: "leise" }, "Öffne nur Dateien, die du eben selbst geteilt hast.")], knopf("Öffnen", () => { D.close(); los(); }), knopf("Verwerfen", () => D.close(), "leise")); } catch (e) { hinweis("Die geteilte Datei konnte nicht gelesen werden."); }
}

/* ---------- Depotauszug aus Bild oder PDF ---------- */
const BILDTYP = "image/*,application/pdf,.pdf";
const auslesKnopf = (t, art, a) => dateiKnopf(t, BILDTYP, (L) => auszugLesen(L, a), art, true);
async function auszugLesen(dateien, a) {
  if (!anlagen().some((x) => x.pos.some((p) => !R.istRest(p)))) return hinweis("Lege zuerst eine Anlage mit Positionen an.");
  const st = el("p", {}, "Datei wird geöffnet"); let weg = false; const D = blatt("Auszug auslesen", [st, el("div", { class: "lauf" }, el("i", {})), el("p", { class: "leise" }, "Das passiert nur auf diesem Gerät. Bild und PDF werden nicht gespeichert.")]); D.addEventListener("close", () => { weg = true; });
  try { const Z = await textLesen(dateien, (t) => { st.textContent = t; }); if (weg) return; D.close(); if (!Z.length) return hinweis("In der Datei wurde kein Text gefunden."); auszugZeigen(Z, a); }
  catch (e) { if (!weg) { D.close(); hinweis(e && /^(Dieses|Das|Eine) /.test(e.message) ? e.message : "Die Datei konnte nicht ausgelesen werden. Prüfe die Internetverbindung."); } }
}
function auszugZeigen(Z, a) {
  const A = anlagen().filter((x) => x.pos.some((p) => !R.istRest(p))), E = new Map(A.map((x) => [x, auswerten(Z, x, K)])); a = a && E.has(a) ? a : A.slice().sort((x, y) => E.get(y).punkte - E.get(x).punkte)[0];
  const box = el("div", {}), w = wahl(A.map((x) => [x.id, x.n]), a.id, { onchange: () => { a = konto(w.value); male(); } }); let lesen = () => ({});
  const male = () => {
    const x = E.get(a), pos = a.pos.filter((p) => !R.istRest(p)), r = R.restVon(a), alt = pos.reduce((s, p) => s + (p.einst || 0), 0), n = Object.keys(x.werte).length, mengeTxt = (p, v) => zf(v, (R.ANLAGEN[p.k] || {}).krypto ? 8 : Number.isInteger(v) ? 0 : 3).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
    const F0 = pos.map((p) => { const q = x.werte[p.id], stk = p.stk !== null, e = ein({ inputmode: "decimal", class: "zahl", maxlength: 16, value: q ? (stk ? mengeTxt(p, q.v) : lesbar(q.v)) : "", placeholder: "nicht gefunden", "aria-label": p.n }); return { p, stk, e, z: el("label", { class: "stand" }, el("span", {}, p.n, el("small", { class: q && q.unsicher ? "schlecht" : "" }, "Bisher " + (stk ? offenZ(mengeTxt(p, p.stk)) + ((R.ANLAGEN[p.k] || {}).krypto ? "" : " Anteile") : F2(R.posWert(p, K))) + (q && q.unsicher ? ". Bitte genau prüfen" : ""))), e) }; });
    const rest = a.art === "depot" ? zahlEin(x.rest, { placeholder: "nicht gefunden" }) : null, eing = zahlEin(x.eing, { placeholder: "nicht gefunden" });
    lesen = () => { const o = { werte: {}, rest: null, eing: 0 }; for (const f of F0) { const t = f.e.value.trim(); if (!t) continue; const v = f.stk ? parseFloat(t.replace(/['’\s]/g, "").replace(",", ".")) : lies(f.e, NaN); if (!(v >= 0)) return "Prüfe den Wert bei " + f.p.n + "."; if (a.art === "depot" && f.stk && !(R.ANLAGEN[f.p.k] || {}).krypto && f.p.k && !Number.isInteger(v)) return "Bei " + f.p.n + " zählen nur ganze Anteile."; o.werte[f.p.id] = v; } if (rest && rest.value.trim()) o.rest = Math.max(0, lies(rest)); if (eing.value.trim()) o.eing = Math.max(0, lies(eing)); return o; };
    box.replaceChildren(...[el("p", { class: n ? "leise" : "schlecht" }, n ? n + " von " + pos.length + " Positionen erkannt. Prüfe die Werte vor dem Speichern. Leere Felder bleiben unverändert." : "Zu diesem Konto wurde nichts erkannt. Wähle ein anderes Konto oder trage die Werte selbst ein."),
      el("fieldset", {}, el("legend", {}, a.art === "s3a" ? "Wert in CHF" : "Positionen"), F0.map((f) => f.z)), rest ? el("label", { class: "stand" }, el("span", {}, "Nicht investiert", el("small", {}, "Bisher " + F2(r ? r.w : 0))), rest) : null, el("label", { class: "stand" }, el("span", {}, "Total eingezahlt", el("small", {}, alt ? "Bisher " + F2(alt) : "Bisher unbekannt")), eing),
      el("details", {}, el("summary", {}, "Erkannter Text"), el("pre", { class: "roh" }, Z.slice(0, 200).join("\n")))].filter(Boolean));
  };
  male(); const D = blatt("Erkannte Werte prüfen", [feld("Gehört zu", w), box], knopf("Werte übernehmen", () => { const o = lesen(); if (typeof o === "string") return hinweis(o); if (!Object.keys(o.werte).length && o.rest === null && !o.eing) return hinweis("Es gibt nichts zu übernehmen."); eintragen(a, K, o); D.close(); sichern(); hinweis(a.n + " ist aktualisiert."); }), knopf("Abbrechen", () => D.close(), "leise"));
}

/* ---------- Seite: Portfolio ---------- */
function sPortfolio() {
  const A = anlagen(), alle = A.flatMap((a) => a.pos), tot = A.reduce((s, a) => s + R.kontoWert(a, K), 0);
  if (!A.length) return [teil("Noch keine Anlagen", "b12", null, el("p", {}, "Lege ein Depot, eine Säule 3a oder Krypto an."), knopf("Anlage hinzufügen", () => kontoBearb(null, "depot")))];
  const seit = R.entwicklung(alle, K, S.start, S.start), ab = (() => { const d = new Date(); if (U.zeit === 7) d.setDate(d.getDate() - 7); else if (U.zeit === 30) d.setMonth(d.getMonth() - 1); else if (U.zeit === 365) d.setFullYear(d.getFullYear() - 1); else return S.start; return R.tag(d); })(), L = R.entwicklung(alle, K, ab, S.start), pz = U.sicht !== "chf", les = el("p", { class: "leise" }), hte = R.heute(alle, K), rs = seit.length ? seit[seit.length - 1].r : 0;
  const mit = alle.filter((p) => p.einst > 0 && R.posWert(p, K) > 0), e = mit.reduce((s, p) => s + p.einst, 0), g = mit.reduce((s, p) => s + R.posWert(p, K), 0) - e, zeiten = [[7, "1 Woche"], [30, "1 Monat"]].concat(S.start < R.tag(new Date(Date.now() - 4e10)) ? [[365, "1 Jahr"]] : [], [[0, "Seit Start"]]);
  const ruhe = "Seit " + tName(L.length ? L[0].t : S.start) + (pz ? ". Rendite ohne Einfluss deiner Einzahlungen" : ". Wert inklusive Einzahlungen");
  return [!Object.keys(K.inst).length ? el("div", { class: "aufgaben" }, el("div", {}, el("span", {}, "Es sind noch keine Kurse geladen. Bis dahin gelten deine eingegebenen Beträge."))) : null,
    kopf(["Wert aller Anlagen", F(tot), "CHF"], ["Letzter Handelstag", V(hte), tot > 0 ? VP(hte / (tot - hte) * 100, 2) : null, vz(hte)], ["Rendite seit " + tName(S.start), VP(rs, 2), "nach Kursentwicklung", vz(rs)], e ? ["Gewinn auf Einzahlungen", V(g), VP(g / e * 100) + " auf " + F(e), vz(g)] : ["Gewinn auf Einzahlungen", "–", "trage ein, wie viel du eingezahlt hast"]),
    el("div", { class: "raster" },
      teil("Entwicklung", "b8", [segmente([["pz", "%"], ["chf", "CHF"]], pz ? "pz" : "chf", (x) => { U.sicht = x; malen(); }), segmente(zeiten, U.zeit, (x) => { U.zeit = x; malen(); })], les, L.length > 1 ? linie(L, (i) => { schreib(les, i === null ? ruhe : tName(L[i].t) + ": " + F(L[i].w) + " CHF, " + VP(L[i].r, 2)); }, pz ? { wert: (x) => x.r, basis: 0, skala: (v) => VP(v, 1), hoehe: innerWidth >= 1000 ? 320 : 230 } : { hoehe: innerWidth >= 1000 ? 320 : 230 }) : el("p", { class: "leise" }, "Der Verlauf erscheint, sobald seit deinem Start zwei Handelstage vorliegen.")),
      verteilungTeil("b4"), A.map((a) => kontoTeil(a, tot)), dauerTeil("b12")),
    el("div", { class: "werkzeug" }, auslesKnopf("Bild oder PDF einlesen", "leise"), knopf("Weitere Anlage hinzufügen", () => kontoBearb(null, "depot")), knopf("Beginn der Entwicklung ändern", startBearb, "leise"))];
}
/* Eine Darstellung für alle Anlagen, egal ob Depot, Säule 3a, Krypto oder später etwas Neues. */
function kontoTeil(a, tot) {
  const w = R.kontoWert(a, K), rest = R.restVon(a), P1 = a.pos.filter((p) => !R.istRest(p)).sort((x, y) => R.posWert(y, K) - R.posWert(x, K) || y.soll - x.soll), h = R.heute(a.pos, K), mit = a.pos.filter((p) => p.einst > 0 && R.posWert(p, K) > 0), e = mit.reduce((s, p) => s + p.einst, 0), g = mit.reduce((s, p) => s + R.posWert(p, K), 0) - e, inv = w - (rest ? rest.w : 0);
  const zl = (p) => { const x = R.posWert(p, K), k = K.inst[p.k], t = k && k.c.length > 1 ? (k.c[k.c.length - 1] / k.c[k.c.length - 2] - 1) * 100 : null, ist = inv > 0 ? x / inv * 100 : 0, gw = p.einst > 0 && x > 0 ? x - p.einst : null, kr = (R.ANLAGEN[p.k] || {}).krypto;
    const st = p.stk !== null ? offenZ(zf(p.stk, kr ? 6 : Number.isInteger(p.stk) ? 0 : 3)) + (kr ? { btc: " BTC", eth: " ETH" }[p.k] || "" : p.stk === 1 ? " Anteil" : " Anteile") + (k ? " zu " + zf(k.c[k.c.length - 1], 2) : "") : k ? "Geschätzt nach " + R.ANLAGEN[p.k].z : "Wert vom " + tName(p.d);
    return el("button", { type: "button", class: "pz", onclick: () => posBearb(a, p) }, el("span", { class: "pn" }, p.n, el("small", {}, st)), funke(p), el("span", { class: "pa" }, P(ist, 1), p.soll ? el("small", {}, "Ziel " + P(p.soll, 0)) : null, el("span", { class: "zielb" }, el("i", { css: { width: Math.min(ist, 100) + "%", background: farbe(a) } }), p.soll ? el("em", { css: { left: Math.min(p.soll, 99) + "%" } }) : null)), el("span", { class: "pt " + (x > 0 && t !== null ? vz(t) : "") }, x > 0 && t !== null ? VP(t, 2) : "–"), el("span", { class: "pg " + (gw !== null ? vz(Math.round(gw)) : "") }, gw !== null ? V(gw) : "–", gw !== null ? el("small", { class: vz(Math.round(gw)) }, VP(gw / p.einst * 100)) : null), el("span", { class: "pw" }, F(x))); };
  return teil([punkt(a), a.n], "b12", [knopf("Einzahlung erfassen", () => einzahlung(a), "mini gelb"), auslesKnopf("Bild oder PDF", "mini", a), knopf("Bearbeiten", () => kontoBearb(a), "mini")],
    el("div", { class: "kz" }, el("div", {}, el("span", {}, "Wert"), el("b", {}, F(w))), el("div", {}, el("span", {}, "Anteil am Portfolio"), el("b", {}, tot > 0 ? P(w / tot * 100, 0) : "–")), el("div", {}, el("span", {}, "Letzter Handelstag"), el("b", { class: vz(Math.round(h)) }, V(h))), el("div", {}, el("span", {}, "Gewinn"), el("b", { class: e ? vz(Math.round(g)) : "" }, e ? V(g) + " (" + VP(g / e * 100) + ")" : "–")), el("button", { type: "button", onclick: () => dauerauftrag(a) }, el("span", {}, "Dauerauftrag"), el("b", {}, dauerText(a)))),
    el("div", { class: "tab" }, el("div", { class: "pz pk", "aria-hidden": "true" }, ["Position", "30 Tage", "Anteil", "Handelstag", "Gewinn", "Wert"].map((t) => el("span", {}, t))), P1.map(zl), !P1.length ? el("p", { class: "leise" }, "Noch keine Position. Füge unter «Bearbeiten» eine hinzu.") : null,
      a.art === "depot" ? el("button", { type: "button", class: "pz rest", onclick: () => restBearb(a) }, el("span", { class: "pn" }, "Nicht investiert", el("small", {}, "Rest, der für keinen ganzen Anteil reichte")), el("span", { class: "pw" }, F2(rest ? rest.w : 0))) : null));
}
/* ---------- Daueraufträge ---------- */
function dauerText(a) { const m = R.monat(), jetzt = R.stufe(a.plan, m), n = (a.plan || []).filter((s) => s.ab > m).sort((x, y) => x.ab.localeCompare(y.ab))[0], t = a.tag ? " am " + a.tag + "." : ""; return jetzt ? F(jetzt) + " pro Monat" + t + (n ? ", ab " + mKurz(n.ab) + " " + n.ab.slice(0, 4) + " " + F(n.b) : "") : n ? F(n.b) + " ab " + mName(n.ab) + t : "Kein Dauerauftrag"; }
function dauerTeil(breite) {
  const n = R.mPlus(R.monat(), 1);
  const neuDa = () => { const w = wahl(S.konten.map((a) => [a.id, a.n]), (S.konten.find((a) => a.art === "bar") || S.konten[0]).id), D = blatt("Dauerauftrag hinzufügen", feld("Auf welches Konto geht das Geld?", w), knopf("Weiter", () => { D.close(); dauerauftrag(konto(w.value)); })); };
  return teil("Daueraufträge", breite, knopf("Hinzufügen", neuDa, "mini"), S.konten.filter((a) => istAnlage(a) || (a.plan || []).length).sort((x, y) => istAnlage(y) - istAnlage(x)).map((a) => { const L = (a.plan || []).filter((s) => s.ab > n).sort((x, y) => x.ab.localeCompare(y.ab)); return el("button", { type: "button", class: "z", onclick: () => dauerauftrag(a) }, el("span", { class: "zl" }, punkt(a), el("span", {}, a.n, el("small", {}, L.length ? L.slice(0, 3).map((s) => "ab " + mName(s.ab) + ": " + F(s.b)).join(", ") : "keine spätere Änderung geplant"))), el("span", { class: "zr" }, F(R.stufe(a.plan, n)), el("small", {}, (a.auto ? "automatisch, " : "") + (a.tag ? "am " + a.tag + "." : "pro Monat")))); }),
    el("p", { class: "leise" }, "Beträge im " + mName(n) + ". Tippe auf eine Zeile, um den Betrag zu ändern."));
}
function dauerauftrag(a, vor) {
  const m = R.monat(), jetzt = R.stufe(a.plan, m), n = (a.plan || []).filter((s) => s.ab > m).sort((x, y) => x.ab.localeCompare(y.ab)), b = zahlEin(vor || jetzt || (n[0] || {}).b || null, { placeholder: "0" }), ab = monatEin(vor || jetzt || !n.length ? R.mPlus(m, 1) : n[0].ab), t = zahlEin(a.tag || null, { placeholder: "z. B. 5", maxlength: 2 }), weg = el("input", { type: "checkbox" }), wl = el("label", { class: "haken" }, weg, el("span", {})), von = wahl([["", "Von ausserhalb der App"]].concat(S.konten.filter((x) => x !== a && !istAnlage(x)).map((x) => [x.id, x.n])), a.von || (!(a.plan || []).length && S.kon.lohn !== a.id ? S.kon.lohn : "")), au = el("input", { type: "checkbox", checked: !!a.auto || !(a.plan || []).length }), zb = R.zielBedarf(S, K).find((x) => x.a === a), info = el("p", { class: "leise" });
  const plan = () => { const g = /^\d{4}-\d{2}$/.test(ab.value) ? ab.value : R.mPlus(m, 1); return R.stufeSetzen((a.plan || []).filter((s) => !(weg.checked && s.ab > g)), g, Math.max(0, lies(b))); };
  const neu = () => { const s = (a.plan || []).filter((x) => x.ab > ab.value); wl.hidden = !s.length; schreib(wl.lastChild, "Spätere Änderungen löschen (" + s.map((x) => "ab " + mName(x.ab) + ": " + F(x.b)).join(", ") + ")"); info.hidden = a.art !== "s3a" || !S.max3a.max; if (!info.hidden && /^\d{4}/.test(ab.value)) { const alt = a.plan, j = ab.value.slice(0, 4); a.plan = plan(); const x = R.plan3a(S, j); a.plan = alt; schreib(info, "Damit zahlst du " + j + " total " + F(x.s) + " in die Säule 3a ein, mit anderen 3a-Verträgen. Erlaubt sind " + F(x.max) + "."); info.className = "leise" + (x.s > x.max + 1 ? " schlecht" : ""); } };
  [b, ab, weg].forEach((e) => e.addEventListener("input", neu)); neu();
  const D = blatt("Dauerauftrag " + a.n, [zb ? el("div", { class: "datei" }, el("b", {}, F(zb.b) + " pro Monat"), el("small", {}, "brauchst du für " + zb.ziele.join(", ") + " bis " + mName(zb.bis))) : null, feld("Betrag pro Monat in CHF", b, "0 beendet den Dauerauftrag."), feld("Gilt ab", ab), feld("Tag im Monat", t, "Ohne Angabe gilt der 1."), feld("Abgebucht von", von), wl, info, el("label", { class: "haken" }, au, el("span", {}, "Jeden Monat automatisch in der App verbuchen", el("small", {}, istAnlage(a) && a.art === "depot" ? "Das Geld erscheint zuerst als «Nicht investiert»." : a.art === "btc" ? "Die Kaufmenge schätzt die App nach dem Tageskurs." : ""))), el("p", { class: "leise" }, "Die App führt nur deine Zahlen nach. Den echten Dauerauftrag richtest du bei deiner Bank ein.")], knopf("Speichern", () => { if (!/^\d{4}-\d{2}$/.test(ab.value)) return hinweis("Wähle einen Monat."); a.plan = plan(); a.tag = Math.min(31, Math.max(0, Math.round(lies(t)))); a.von = von.value; a.auto = au.checked ? a.auto || R.tag() : ""; D.close(); sichern(); hinweis("Dauerauftrag gespeichert."); }), knopf("Alle Stufen bearbeiten", () => { D.close(); const s = stufenFeld(a.plan || [], "Betrag pro Monat"), E = blatt("Alle Stufen, " + a.n, s.box, knopf("Speichern", () => { a.plan = s.wert(); E.close(); sichern(); })); }, "leise"));
}
/* ---------- Einzahlung und Kauf ---------- */
function einzahlung(a) {
  const pos = a.pos.filter((p) => !R.istRest(p)); if (!pos.length) { hinweis("Füge zuerst eine Position hinzu."); return posBearb(a, null); }
  const r0 = R.restVon(a), alt = r0 ? r0.w : 0, ganz = pos.filter((p) => p.stk !== null), kr = (p) => !!(R.ANLAGEN[p.k] || {}).krypto, plan = R.stufe(a.plan, R.monat()), b = zahlEin(a.auto && alt > 0 ? 0 : plan || null, { placeholder: "0.00" }), d = el("input", { type: "date", value: R.tag(), max: R.tag() }), von = kontoWahl(a.von, "Nicht abziehen"), rest = el("b", {}), kurs = (p) => (p.k ? R.kursAm(K, p.k, d.value || undefined) : 0) || p.ek || 0;
  const Z = ganz.map((p) => ({ p, e: ein({ inputmode: "decimal", class: "zahl", maxlength: 14, "aria-label": "Anteile " + p.n }) })), menge = (z) => { const v = parseFloat(z.e.value.replace(/['’]/g, "").replace(",", ".")); return v > 0 ? (kr(z.p) ? v : Math.floor(v)) : 0; };
  const topf = () => lies(b) + alt, uebrig = () => topf() - Z.reduce((s, z) => s + menge(z) * kurs(z.p), 0), zeigRest = () => { if (!Z.length) return; const u = uebrig(); schreib(rest, Z.every((z) => kr(z.p)) ? "" : F2(u)); rest.className = u < -.5 ? "schlecht" : ""; };
  const vorschlag = () => { if (!Z.length) return; const t = topf(), pl = Z.some((z) => z.p.soll > 0) ? R.kaufplan(a, K, t) : null; Z.forEach((z) => { const k = kurs(z.p); z.e.value = kr(z.p) ? (k && Z.length === 1 ? (t / k).toFixed(6) : "") : String(pl ? (pl.P.find((x) => x.p === z.p) || { n: 0 }).n : Z.length === 1 && k ? Math.floor(t / k) : 0); }); zeigRest(); };
  b.addEventListener("input", vorschlag); d.addEventListener("input", zeigRest); Z.forEach((z) => z.e.addEventListener("input", zeigRest)); vorschlag();
  const nurKr = Z.length && Z.every((z) => kr(z.p));
  const D = blatt("Einzahlung " + a.n, [a.auto && alt > 0 ? el("p", { class: "leise" }, "Dein Dauerauftrag ist schon verbucht und liegt als «Nicht investiert» bereit. Trage hier nur ein, was du damit gekauft hast.") : null, feld("Einbezahlt in CHF", b), feld("Datum", d), feld("Bezahlt von", von),
    Z.length ? el("fieldset", {}, el("legend", {}, nurKr ? "Gekaufte Menge" : "Gekaufte ganze Anteile"), el("p", { class: "leise" }, nurKr ? "Vorschlag nach aktuellem Kurs. Trage die genaue Menge aus der Abrechnung ein." : "Vorschlag nach deiner Zielaufteilung. Passe ihn an, falls das Depot etwas anderes gekauft hat."), Z.map((z) => el("label", { class: "stand" }, el("span", {}, z.p.n, el("small", {}, kurs(z.p) ? "Kurs " + zf(kurs(z.p), 2) : "kein Kurs")), z.e)), nurKr ? null : zeile("Bleibt nicht investiert", rest)) : el("p", { class: "leise" }, "Der Betrag wird nach der heutigen Aufteilung auf die Positionen verteilt.")], knopf("Einzahlung speichern", () => {
    const x = lies(b); if (!(x > 0) && !(alt > 0)) return hinweis("Trage einen Betrag ein."); if (!/^\d{4}-\d{2}-\d{2}$/.test(d.value) || d.value > R.tag()) return hinweis("Wähle ein Datum bis heute.");
    if (!nurKr && uebrig() < -Math.max(5, topf() * .03)) return hinweis("Die Anteile kosten mehr, als verfügbar ist."); if (nurKr && !Z.some((z) => menge(z) > 0)) return hinweis("Trage die gekaufte Menge ein.");
    R.einzahlen(a, K, { b: x, d: d.value, n: Object.fromEntries(Z.map((z) => [z.p.id, menge(z)])), rest: nurKr ? 0 : Math.max(0, uebrig()) }); if (konto(von.value) && x > 0) S.einmal.push({ id: neuId("e"), m: d.value.slice(0, 7), d: d.value, n: "Einzahlung " + a.n, b: x, von: von.value, nach: "", auto: 0, ok: 1, da: 0, aus: 0, z: Date.now(), info: "" }); D.close(); sichern(); hinweis("Einzahlung gespeichert.");
  }));
}
function restBearb(a) { const r = R.restVon(a), b = zahlEin(r ? r.w : 0), D = blatt("Nicht investiert bei " + a.n, [el("p", { class: "leise" }, "Geld, das im Depot liegt und für keinen ganzen Anteil gereicht hat."), feld("Betrag in CHF", b)], knopf("Speichern", () => { R.restSetzen(a, lies(b)); D.close(); sichern(); })); }
function startBearb() { const d = el("input", { type: "date", value: S.start, max: R.tag() }), D = blatt("Beginn der Entwicklung", [el("p", { class: "leise" }, "Vor diesem Tag zeigt die App keine Entwicklung. Pro Position kannst du zusätzlich festlegen, seit wann du investiert bist."), feld("Beginn", d)], knopf("Speichern", () => { if (!/^\d{4}-\d{2}-\d{2}$/.test(d.value) || d.value > R.tag()) return hinweis("Wähle ein Datum bis heute."); anlagen().forEach((a) => a.pos.forEach((p) => { if (p.seit === S.start) p.seit = d.value; })); S.start = d.value; D.close(); sichern(); })); }
function posBearb(a, p) {
  const neu = !p; p = p || { id: neuId("p"), n: "", k: a.art === "btc" ? "btc" : "", stk: a.art === "s3a" ? null : 0, w: 0, d: R.tag(), soll: 0, einst: null, ek: 0, seit: R.tag(), kf: [] };
  const n = ein({ value: p.n }), k = wahl([["", "Keinem, Wert von Hand"]].concat(Object.entries(R.ANLAGEN).filter(([i]) => K.inst[i] || i === p.k || !Object.keys(K.inst).length).map(([i, x]) => [i, x.n])), p.k), art = wahl([["stk", "Anzahl Anteile"], ["w", "Betrag in CHF"]], p.stk === null ? "w" : "stk"), menge = ein({ value: p.stk === null ? "" : String(p.stk), inputmode: "decimal", class: "zahl" }), w = zahlEin(R.rund(R.posWert(p, K))), e = zahlEin(p.einst, { placeholder: "unbekannt" }), s = zahlEin(p.soll || null, { placeholder: "kein Ziel" }), seit = el("input", { type: "date", value: p.seit || S.start, max: R.tag() }), fm = feld("Anzahl", menge), fw = feld("Heutiger Wert in CHF", w), z = () => { fm.hidden = art.value !== "stk"; fw.hidden = art.value === "stk"; };
  art.addEventListener("change", z); z(); const w0 = w.value;
  const D = blatt(neu ? "Position hinzufügen" : p.n, [feld("Bezeichnung", n), feld("Kurs folgt", k, a.art === "s3a" ? "3a-Fonds haben keinen Börsenkurs. Wähle den passenden Index." : null), feld("Erfasst als", art), fm, fw, feld("Total eingezahlt in CHF", e, "Damit rechnet die App deinen Gewinn."), feld("Ziel in Prozent", s), feld("Investiert seit", seit)], knopf("Speichern", () => {
    if (!n.value.trim()) return hinweis("Gib der Position eine Bezeichnung."); p.n = n.value.trim(); const kw = k.value !== p.k; p.k = k.value; const x = R.ANLAGEN[p.k] || {};
    if (art.value === "stk") { const v = Math.max(0, parseFloat(menge.value.replace(/['’]/g, "").replace(",", ".")) || 0); if (a.art === "depot" && x.n && !x.krypto && !Number.isInteger(v)) return hinweis("Hier zählen nur ganze Anteile. Den Rest trägst du bei «Nicht investiert» ein."); p.stk = v; } else if (p.stk !== null || w.value !== w0 || neu || kw) { p.stk = null; p.w = Math.max(0, lies(w)); p.d = R.tag(); }
    p.einst = e.value.trim() ? Math.max(0, lies(e)) : null; p.soll = Math.min(100, Math.max(0, lies(s))); if (/^\d{4}-\d{2}-\d{2}$/.test(seit.value)) p.seit = seit.value; if (neu) a.pos.push(p); R.ganzeAnteile(a, K); D.close(); sichern(); hinweis("Position gespeichert.");
  }), neu ? null : knopf("Entfernen", () => { D.close(); frage("Position entfernen?", "«" + p.n + "» wird aus " + a.n + " gelöscht.", "Entfernen", () => { a.pos = a.pos.filter((x) => x !== p); sichern(); }); }, "leise rotschrift"));
}
/* ---------- Seite: Zukunft ---------- */
function sZukunft() {
  if (!S.konten.length) return [teil("Noch keine Konten", "b12", null, profilKnopf())];
  const an = S.annahmen, o = { jahre: an.jahre, teuerung: an.teuerung, extra: U.extra }, p = R.prognose(S, K, o), n = p.total.length - 1, un = el("p", { class: "leise" }), kw = [el("b", {}), el("b", {}), el("b", { class: "gut" }), el("b", {})], kl = el("span", {});
  const Z = p.konten.map((a, i) => ({ a, r: p.reihen[i], e: el("b", {}), q: el("span", {}) })).filter((x) => R.ARTEN[x.a.art].zaehlt && Math.max(...x.r) > 1);
  const zeig = (i) => { kl.textContent = "Vermögen im " + mName(p.monate[i]); schreib(kw[0], F(p.total[i])); schreib(kw[1], F(p.eigen[i])); schreib(kw[2], V(p.total[i] - p.eigen[i])); schreib(kw[3], F(p.total[i] * .04 / 12)); Z.forEach((x) => { schreib(x.e, F(x.r[i])); x.q.textContent = p.total[i] > 0 ? P(x.r[i] / p.total[i] * 100, 0) : ""; }); }; zeig(n);
  un.textContent = "Berühre das Diagramm, um jedes Jahr abzulesen.";
  const setz = (f) => (v) => { f(v); sichern(); }, enden = [1, 3, 5, 10, 20, 39].map((j) => ({ j, w: [-3, 0, 3].map((plus) => R.prognose(S, K, { ...o, plus, jahre: j }).total.pop()) })), ex = el("input", { type: "range", min: -500, max: 1500, step: 50, value: U.extra, "aria-label": "Mehr oder weniger sparen pro Monat" }), exT = el("b", {}, V(U.extra)); ex.addEventListener("input", () => { schreib(exT, V(+ex.value)); }); ex.addEventListener("change", () => { U.extra = +ex.value; malen(); });
  return [el("div", { class: "kpis" }, el("div", { class: "kpi" }, kl, kw[0], el("small", {}, "mit deinen Renditen")), el("div", { class: "kpi" }, el("span", {}, "Eigenes Geld"), kw[1]), el("div", { class: "kpi" }, el("span", {}, "Rendite"), kw[2]), el("div", { class: "kpi" }, el("span", {}, "4 % davon pro Monat"), kw[3], el("small", {}, "Faustregel für Entnahmen"))),
    el("div", { class: "raster" },
      teil("Prognose", "b8", segmente([5, 10, 20, 39].map((j) => [j, j + " J."]), an.jahre, setz((j) => { an.jahre = j; })), un, schichten(p, zeig)),
      el("div", { class: "stapel b4" }, teil("Annahmen", "", null, el("span", { class: "fl" }, "Erwartete Rendite pro Jahr"), anlagen().map((a) => el("label", { class: "stand rend" }, el("span", {}, punkt(a), a.n), el("span", { class: "pe" }, ein({ inputmode: "text", class: "zahl", maxlength: 6, value: String(R.renditeVon(a, S)), "aria-label": "Rendite " + a.n + " in Prozent", onchange: (e) => { const v = parseFloat(e.target.value.replace(",", ".").replace(/[−–]/, "-")); if (!isFinite(v) || v < -50 || v > 50) { e.target.value = String(R.renditeVon(a, S)); return hinweis("Trage einen Wert zwischen -50 und 50 ein."); } a.r = Math.round(v * 100) / 100; sichern(); } }), "%"))), el("p", { class: "leise" }, "Zum Vergleich: Weltweite Aktien brachten langfristig oft 5 bis 7 Prozent pro Jahr, mit starken Schwankungen. Für Bitcoin gibt es keinen verlässlichen Wert."), el("span", { class: "fl" }, "Kaufkraft"), segmente([[0, "Ohne Teuerung"], [1, "1 % Teuerung"]], an.teuerung, setz((t) => { an.teuerung = t; })), el("label", { class: "regler" }, el("span", {}, "Monatlich mehr oder weniger sparen ", exT), ex)),
        teil("Zusammensetzung", "", null, Z.map((x) => el("div", { class: "lz" }, punkt(x.a), el("span", { class: "ln" }, x.a.n), x.q, x.e)))),
      teil("Szenarien", "b6", null, el("div", { class: "tw" }, el("table", {}, el("thead", {}, el("tr", {}, ["Zeit", "3 % tiefer", "Deine Annahme", "3 % höher"].map((t) => el("th", { scope: "col" }, t)))), el("tbody", {}, enden.map((x) => el("tr", {}, el("th", { scope: "row" }, x.j === 1 ? "1 Jahr" : x.j + " Jahre"), x.w.map((w) => el("td", {}, F(w)))))))), el("p", { class: "leise" }, "Eine Rechnung, keine Vorhersage. Börsen schwanken stark, einzelne Jahre können deutlich im Minus liegen. Die Pensionskasse fehlt.")),
      saeule3aTeil("b6"),
      zieleTeil("b12"),
      dauerTeil("b6"),
      umbuchTeil("b6"),
      steuerTeil("b6"))];
}
function stufenFeld(L, titel) {
  const box = el("div", { class: "stufen" }), Z = L.map((s) => ({ ...s }));
  const m = () => box.replaceChildren(el("span", { class: "fl" }, titel), ...Z.map((s, i) => el("div", { class: "stufe" }, el("input", { type: "month", value: s.ab, "aria-label": "Ab Monat", onchange: (e) => { s.ab = e.target.value; } }), zahlEin(s.b, { "aria-label": "Betrag", oninput: (e) => { s.b = lies(e.target); } }), el("button", { type: "button", class: "zu", "aria-label": "Zeile entfernen", onclick: () => { Z.splice(i, 1); m(); } }, "×"))), el("button", { type: "button", class: "text", onclick: () => { Z.push({ ab: Z.length ? R.mPlus(Z[Z.length - 1].ab || R.monat(), 1) : R.mPlus(R.monat(), 1), b: 0 }); m(); } }, "Betrag ab Monat hinzufügen"));
  m(); return { box, wert: () => Z.filter((s) => /^\d{4}-\d{2}$/.test(s.ab)).sort((a, b) => a.ab.localeCompare(b.ab)) };
}
const monatEin = (v) => el("input", { type: "month", value: v });
function max3a() { const m = zahlEin(S.max3a.max), n = zahlEin(S.max3a.neben), D = blatt("Säule 3a", [feld("Maximalbetrag pro Jahr", m), feld("Davon an andere 3a-Verträge", n, "Zum Beispiel die Prämie der Risikoversicherung.")], knopf("Speichern", () => { S.max3a = { max: Math.max(0, lies(m)), neben: Math.max(0, lies(n)) }; D.close(); sichern(); })); }
const VORLAGEN = ["Notgroschen", "Steuern", "Ferien", "Wohnung", "Auto", "Hausbau"];
function zieleTeil(breite) {
  const L = S.ziele.slice().sort((x, y) => (x.bis || "9").localeCompare(y.bis || "9")).map((z) => ({ z, x: R.zielStand(S, K, z) })), tot = R.zieleTotal(S, K);
  return teil("Sparziele", breite, knopf("Ziel hinzufügen", () => zielBearb(null), "mini gelb"), !L.length ? el("p", { class: "leise" }, "Zum Beispiel Notgroschen, Ferien, Wohnung oder Hausbau. Du siehst dann, wie viel du pro Monat sparen musst.") : [tot > 0 ? el("div", { class: "paar" }, el("b", {}, F(tot)), el("span", {}, "pro Monat für alle Ziele mit Termin")) : null, tot > 0 ? el("div", { class: "bedarf" }, el("div", { class: "bk1", "aria-hidden": "true" }, ["So viel sparst du auf", "Nötig", "Dauerauftrag", ""].map((t) => el("span", {}, t))), R.zielBedarf(S, K).map((q) => { const gut = q.plan >= q.b - .5; return el("div", {}, el("span", { class: "bn" }, punkt(q.a), el("span", {}, q.a.n, el("small", {}, q.ziele.join(", ")))), el("b", { "data-l": "Nötig" }, F(q.b)), el("span", { class: gut ? "gut" : "schlecht", "data-l": "Dauerauftrag" }, F(q.plan)), knopf(gut ? "Ansehen" : q.plan > 0 ? "Anpassen" : "Einrichten", () => dauerauftrag(q.a, gut ? 0 : q.b), gut ? "mini" : "mini gelb")); })) : null, el("div", { class: "ziele" }, L.map(({ z, x }) => el("button", { type: "button", class: "zk", onclick: () => zielBearb(z) },
    el("span", { class: "bgk" }, el("b", {}, z.n), el("span", { class: "bgz" }, z.bis ? "bis " + mName(z.bis) : "ohne Termin")), el("span", { class: "zkw" }, el("b", {}, F(x ? x.w : 0)), " von " + F(z.b), el("em", {}, P(x && z.b ? Math.min(100, x.w / z.b * 100) : 0, 0))), balken(x && z.b ? Math.min(100, x.w / z.b * 100) : 0), x ? zielInfo(x, z) : el("small", { class: "schlecht" }, "Das Konto fehlt. Tippe, um eines zu wählen."))))]);
}
function zielInfo(x, z) {
  const T1 = x.teile, o = [];
  if (x.da) o.push(el("small", { class: "gut" }, "Erreicht")); else if (x.vorbei) o.push(el("small", { class: "schlecht" }, "Der Termin ist erreicht, es fehlen " + F(z.b - x.w)));
  else if (z.bis) o.push(el("span", { class: "zielm" }, el("b", {}, F(x.noetig)), " pro Monat sparen, noch " + x.n + (x.n === 1 ? " Monat" : " Monate")));
  else o.push(el("small", {}, x.m ? "Mit deinem Dauerauftrag im " + mName(x.m) + " erreicht" : "Mit den heutigen Daueraufträgen nicht erreicht"));
  o.push(el("span", { class: "zt" }, el("span", { class: "ztk" }, el("span", {}, "Konto"), el("span", {}, "Bereit"), z.bis ? el("span", {}, "Pro Monat") : null, z.bis ? el("span", {}, "Soll am Stichtag") : null), T1.map((t) => el("span", { class: z.bis ? "" : "kurz" }, el("span", {}, punkt(t.a), t.a.n), el("span", {}, F(t.w) + " / " + F(t.ziel)), z.bis ? el("span", {}, F(t.noetig)) : null, z.bis ? el("span", {}, F(t.stand)) : null))));
  if (z.bis && !x.da && !x.vorbei) o.push(el("small", { class: x.fehlt > 1 ? "schlecht" : "gut" }, x.fehlt > 1 ? "Deine Daueraufträge auf diese Konten sind im Schnitt " + F(x.fehlt) + " pro Monat zu tief" : "Deine Daueraufträge reichen dafür"));
  if (T1.some((t) => t.andere) && z.bis) o.push(el("small", {}, "«Soll am Stichtag» ist der nötige Kontostand, inklusive deiner anderen Ziele auf dem Konto"));
  return o;
}
function zielBearb(z) {
  const neu = !z, erstes = (S.konten.find((a) => a.art === "bar") || S.konten[0] || {}).id || ""; z = z || { id: neuId("z"), n: "", konto: erstes, teile: [{ k: erstes, p: 100 }], b: 0, bis: R.mPlus(R.monat(), 12) };
  const n = ein({ value: z.n, placeholder: "z. B. Ferien" }), b = zahlEin(z.b || null), bis = el("input", { type: "month", value: z.bis || "", min: R.mPlus(R.monat(), 1) }), erg = el("div", { class: "datei" }), da = el("input", { type: "checkbox" }), dl = el("label", { class: "haken" }, da, el("span", {}, "Daueraufträge so erhöhen, dass alle Ziele auf diesen Konten aufgehen"));
  let Z = z.teile.map((t) => ({ ...t })), hand = !neu && Z.length > 1; const box = el("div", {}), gleich = () => { const g = Math.floor(100 / Z.length); Z.forEach((t, i) => { t.p = i ? g : 100 - g * (Z.length - 1); }); };
  const probe = () => ({ ...z, konto: (Z[0] || {}).k || "", teile: Z.filter((t) => t.k && t.p > 0).map((t) => ({ ...t })), b: Math.max(0, lies(b)), bis: /^\d{4}-\d{2}$/.test(bis.value) ? bis.value : "" });
  const rechne = () => { const q = probe(), x = q.b > 0 && q.teile.length ? R.zielStand({ ...S, ziele: S.ziele.filter((y) => y.id !== z.id).concat(q) }, K, q) : null; erg.hidden = !x; dl.hidden = !x || !(x.fehlt > 1); if (x) erg.replaceChildren(...[zielInfo(x, q), x.teile.filter((t) => t.einmal).map((t) => el("small", {}, "Geplante einmalige Vorgänge auf " + t.a.n + " (" + V(t.einmal) + ") sind berücksichtigt.")), x.teile.some((t) => istAnlage(t.a)) ? el("small", {}, "Anlagen schwanken im Wert. Die App rechnet hier ohne Rendite.") : null].flat(9).filter(Boolean)); };
  const male = () => { box.replaceChildren(...S.konten.map((a) => { const t = Z.find((x) => x.k === a.id), c = el("input", { type: "checkbox", checked: !!t, onchange: () => { if (t) { if (Z.length === 1) { c.checked = true; return hinweis("Mindestens ein Konto muss gewählt sein."); } Z = Z.filter((x) => x !== t); } else Z.push({ k: a.id, p: 0 }); if (!hand || !t) gleich(); hand = false; male(); rechne(); } }); return el("div", { class: "zw" }, el("label", {}, c, punkt(a), el("span", {}, a.n, el("small", {}, F(R.kontoWert(a, K))))), t && Z.length > 1 ? el("span", { class: "pe" }, ein({ inputmode: "decimal", class: "zahl", maxlength: 5, value: String(Math.round(t.p * 10) / 10), "aria-label": "Anteil " + a.n + " in Prozent", "data-k": a.id, oninput: (e) => { t.p = Math.min(100 - (Z.length - 1), Math.max(0, lies(e.target))); hand = true; const andere = Z.filter((x) => x !== t), su = andere.reduce((q, x) => q + x.p, 0) || 1; let rest = 100 - t.p; andere.forEach((x, i) => { x.p = i === andere.length - 1 ? Math.round(rest * 10) / 10 : Math.round(x.p / su * (100 - t.p) * 10) / 10; rest -= x.p; const f = box.querySelector(`[data-k="${CSS.escape(x.k)}"]`); if (f) f.value = String(x.p); }); rechne(); } }), "%") : null); }), ...(Z.length > 1 ? [el("div", { class: "kn" }, knopf("Gleich verteilen", () => { gleich(); hand = false; male(); rechne(); }, "leise klein"), knopf("Nach Guthaben verteilen", () => { const w = Z.map((t) => Math.max(0, R.kontoWert(konto(t.k), K))), s = w.reduce((q, x) => q + x, 0); if (!s) return hinweis("Auf diesen Konten liegt noch kein Geld."); Z.forEach((t, i) => { t.p = Math.max(1, Math.round(w[i] / s * 100)); }); hand = true; male(); rechne(); }, "leise klein"))] : [])); };
  const vor = neu ? el("div", { class: "chips" }, VORLAGEN.map((t) => el("button", { type: "button", onclick: () => { n.value = t; const a = S.konten.find((k) => k.art === (t === "Steuern" ? "steuer" : "bar")); if (t === "Steuern" && S.steuer.b > 0) { b.value = lesbar(S.steuer.b); bis.value = S.steuer.j + "-12"; } if (t === "Notgroschen") bis.value = ""; if (a) { Z = [{ k: a.id, p: 100 }]; male(); } rechne(); } }, t))) : null;
  [b, bis].forEach((e) => e.addEventListener("input", rechne)); male(); rechne();
  const D = blatt(neu ? "Sparziel hinzufügen" : "Sparziel ändern", [vor, feld("Name", n), feld("Zielbetrag in CHF", b), feld("Erreichen bis", bis, "Leer lassen, wenn es keinen Termin gibt."), el("fieldset", {}, el("legend", {}, "Hier sparst du das Geld an"), el("p", { class: "leise" }, "Du kannst mehrere Konten wählen."), box), erg, dl], knopf("Speichern", () => {
    const q = probe(); if (!(q.b > 0)) return hinweis("Trage einen Zielbetrag ein."); if (!q.teile.length) return hinweis("Wähle mindestens ein Konto."); if (q.bis && q.bis <= R.monat() && q.bis !== z.bis) return hinweis("Wähle einen Monat in der Zukunft."); Object.assign(z, q, { n: n.value.trim() || "Ziel" }); if (neu) S.ziele.push(z);
    let zuviel = false; if (!dl.hidden && da.checked) z.teile.forEach((t) => { const a = konto(t.k); if (!a) return; const alt = a.plan, J = [0, 1, 2, 3].map((q) => String(+R.monat().slice(0, 4) + q)), vor = J.map((q) => R.plan3a(S, q).s); a.plan = R.planFuerZiele(S, K, a);
      /* Die Säule 3a nie über das erlaubte Maximum heben. */
      if (a.art === "s3a" && S.max3a.max && J.some((q, i) => { const x = R.plan3a(S, q); return x.s > x.max + 1 && x.s > vor[i] + .5; })) { a.plan = alt; zuviel = true; } }); D.close(); sichern(); hinweis(zuviel ? "Ziel gespeichert. Die Säule 3a blieb unverändert, sonst wäre sie über dem Maximum." : "Ziel gespeichert.");
  }), neu ? null : knopf("Löschen", () => { S.ziele = S.ziele.filter((x) => x !== z); D.close(); sichern(); }, "leise rotschrift"));
}
/* ---------- Umbuchungen und einmalige Vorgänge ---------- */
const wegText = (e) => ((konto(e.von) || {}).n || "von aussen") + " → " + ((konto(e.nach) || {}).n || "Ausgabe");
function umbuchTeil(breite) {
  const L = S.einmal.filter(R.steht_aus).sort((x, y) => (x.d || x.m).localeCompare(y.d || y.m)), O = S.einmal.filter((e) => e.ok).sort((x, y) => y.d.localeCompare(x.d)), z = (e) => zeile(el("span", {}, e.n || "Umbuchung", el("small", {}, (e.d ? tName(e.d) : mName(e.m) + ", Tag fehlt") + ", " + wegText(e)), e.ok && e.info ? el("small", {}, offenZ(e.info)) : null), el("span", {}, F(e.b), el("small", { class: "zs" }, e.ok ? "verbucht" : e.auto ? "automatisch" : "nur geplant")), { onclick: () => umbuchung(e) });
  return teil("Umbuchungen und einmalige Vorgänge", breite, knopf("Hinzufügen", () => umbuchung(null), "mini gelb"), L.length ? L.map(z) : el("p", { class: "leise" }, "Nichts geplant. Plane zum Beispiel eine Umbuchung vom Depot aufs Sparkonto oder eine grosse Ausgabe."), O.length ? el("details", {}, el("summary", {}, "Verbucht (" + O.length + ")"), O.slice(0, 40).map(z)) : null);
}
function umbuchung(e) {
  const neu = !e; e = e || { id: neuId("e"), m: R.monat(), d: R.tag(), n: "", b: 0, von: "", nach: "", auto: 1, ok: 0, da: 0, aus: 0, z: 0, info: "" };
  if (e.ok) { const D = blatt(e.n || "Umbuchung", [el("p", { class: "gb" }, F2(e.b)), el("p", {}, wegText(e)), el("p", { class: "leise" }, "Verbucht für den " + tName(e.d) + (e.info ? ". " : ""), e.info ? offenZ(e.info) : "")], knopf("Rückgängig machen", () => { const f = R.rueckgaengig(S, K, e); if (f) return hinweis(f); if (!e.da) { S.einmal = S.einmal.filter((x) => x !== e); } D.close(); sichern(); hinweis("Rückgängig gemacht."); }, "leise rotschrift")); return; }
  const K0 = S.konten.map((a) => [a.id, a.n]), n = ein({ value: e.n, placeholder: "freiwillig, z. B. Anzahlung Auto" }), d = el("input", { type: "date", value: e.d || e.m + "-01" }), b = zahlEin(e.b || null), v = wahl([["", "Von aussen (z. B. Bonus)"]].concat(K0), e.von), z = wahl([["", "Ausgabe, verlässt meine Konten"]].concat(K0), e.nach), au = el("input", { type: "checkbox", checked: neu || !!e.auto || !e.d }), info = el("div", { class: "datei" });
  const zeig = () => { const x = lies(b), V1 = konto(v.value), Z1 = konto(z.value), da = d.value <= R.tag(), L = []; info.hidden = !(x > 0) || (!V1 && !Z1); if (info.hidden) return;
    [[V1, -x], [Z1, x]].forEach(([a, q]) => { if (!a) return; const w = R.kontoWert(a, K); L.push(zeile(el("span", {}, punkt(a), a.n), F(w) + " → " + F(w + q))); if (q < 0 && w + q < -.5) L.push(el("small", { class: "schlecht" }, "Heute liegt dort zu wenig Geld.")); if (!istAnlage(a) && da && d.value < a.d) L.push(el("small", {}, "Den Stand von " + a.n + " hast du erst am " + tName(a.d) + " bestätigt. Er ändert sich dadurch nicht mehr.")); });
    if (V1 && istAnlage(V1)) L.push(el("small", {}, "Die App nimmt zuerst nicht investiertes Geld und verkauft den Rest rechnerisch. Verkaufen musst du selbst bei " + V1.n + ". Lies danach einen Auszug ein.")); if (V1 && V1.art === "s3a") L.push(el("small", { class: "schlecht" }, "Aus der Säule 3a kannst du nur in gesetzlichen Ausnahmen Geld beziehen.")); info.replaceChildren(...L); };
  [b, d, v, z].forEach((q) => q.addEventListener("input", zeig)); zeig();
  const D = blatt(neu ? "Umbuchen oder Vorgang planen" : "Vorgang ändern", [feld("Betrag in CHF", b), feld("Datum", d), feld("Von", v), feld("Nach", z), feld("Bezeichnung", n), info, el("label", { class: "haken" }, au, el("span", {}, "Am gewählten Tag automatisch verbuchen", el("small", {}, "Ohne Haken zählt der Vorgang nur in der Prognose.")))], knopf("Speichern", () => {
    if (!(lies(b) > 0)) return hinweis("Trage einen Betrag ein."); if (!/^20\d{2}-\d{2}-\d{2}$/.test(d.value)) return hinweis("Wähle ein Datum."); if (!v.value && !z.value) return hinweis("Wähle mindestens ein Konto."); if (v.value === z.value) return hinweis("Wähle zwei verschiedene Konten.");
    const alt = { ...e }; Object.assign(e, { n: n.value.trim(), d: d.value, m: d.value.slice(0, 7), b: lies(b), von: v.value, nach: z.value, auto: au.checked ? 1 : 0, z: Date.now() });
    let t = "Vorgang gespeichert."; if (e.auto && e.d <= R.tag()) { const f = R.ausfuehren(S, K, e); if (f) { Object.assign(e, alt); return hinweis(f); } t = "Verbucht."; } if (neu) S.einmal.push(e); D.close(); sichern(); hinweis(t);
  }), neu ? null : knopf("Löschen", () => { if (e.da) e.aus = 1; else S.einmal = S.einmal.filter((x) => x !== e); D.close(); sichern(); }, "leise rotschrift"));
}

/* ---------- Konten und Budgets ändern ---------- */
function kontoStaende() {
  const dt = el("input", { type: "date", value: R.tag(), max: R.tag(), min: S.start }), L = [], g = S.konten.map((a) => {
    if (!istAnlage(a)) { const e = zahlEin(R.rund(R.kontoWert(a, K))), v0 = () => lesbar(dt.value === R.tag() ? R.kontoWert(a, K) : R.kontoAm(a, K, dt.value, S.start)); dt.addEventListener("input", () => { if (/^\d{4}-\d{2}-\d{2}$/.test(dt.value)) e.value = v0(); }); L.push((d) => { if (d === R.tag()) R.standSetzen(a, lies(e, R.kontoWert(a, K))); else if (e.value !== v0()) R.standNachtragen(a, d, lies(e, a.b)); }); return el("label", { class: "stand" }, el("span", {}, punkt(a), a.n), e); }
    const P0 = a.pos.filter((p) => !R.istRest(p) && p.stk === null); if (!P0.length) return null;
    const fs = el("fieldset", {}, el("legend", {}, punkt(a), a.n), P0.map((p) => { const e = zahlEin(R.rund(R.posWert(p, K))), v0 = e.value; L.push((d) => { if (d === R.tag() && e.value !== v0) { p.w = Math.max(0, lies(e, p.w)); p.d = R.tag(); } }); return el("label", { class: "stand" }, el("span", {}, p.n), e); })); dt.addEventListener("input", () => { fs.hidden = dt.value !== R.tag(); }); return fs;
  });
  const D = blatt("Kontostände aktualisieren", [el("p", { class: "leise" }, "Trage ein, was auf deinen Konten steht. Einmal im Monat genügt. Mit einem früheren Datum trägst du alte Stände nach."), feld("Stand vom", dt), g], knopf("Stände speichern", () => { if (!/^\d{4}-\d{2}-\d{2}$/.test(dt.value) || dt.value > R.tag()) return hinweis("Wähle ein Datum bis heute."); L.forEach((f) => f(dt.value)); D.close(); sichern(); hinweis("Kontostände gespeichert."); }));
}
/* Ein Fenster für jedes Konto: Bezeichnung, Farbe, Stand, Dauerauftrag, Positionen. */
function kontoBearb(a, vorgabe) {
  const neu = !a; a = a || { id: neuId("k"), n: "", art: vorgabe || "bar", b: 0, zins: 0, d: R.tag(), plan: [], f: null, tag: 0 };
  const n = ein({ value: a.n, placeholder: "z. B. Relai oder Sparkonto" }), art = wahl(Object.entries(R.ARTEN).map(([k, x]) => [k, x.n]), a.art), w0 = neu || istAnlage(a) ? 0 : R.rund(R.kontoWert(a, K)), b = zahlEin(w0), z = zahlEin(a.zins || 0), fb = feld("Kontostand in CHF", b), fz = feld("Zins in Prozent pro Jahr", z), pos = (a.pos || []).filter((p) => !R.istRest(p)), e0 = pos.reduce((s, p) => s + (p.einst || 0), 0), e = zahlEin(e0 || null, { placeholder: "unbekannt" }), m = () => { fb.hidden = fz.hidden = !!R.ARTEN[art.value].anlage; }; art.addEventListener("change", m); m();
  let f = a.f; const FW = el("div", { class: "farben", role: "group", "aria-label": "Farbe" }, Array.from({ length: 9 }, (_, i) => el("button", { type: "button", "aria-label": "Farbe " + (i + 1), "aria-pressed": String(i === f), css: { background: "var(--s" + i + ")" }, onclick: (ev) => { f = i; [...FW.children].forEach((x) => x.setAttribute("aria-pressed", String(x === ev.currentTarget))); } })));
  const D = blatt(neu ? "Konto hinzufügen" : a.n, [feld("Bezeichnung", n), neu ? feld("Art", art) : null, fb, fz, el("span", { class: "fl" }, "Farbe"), FW,
    !neu && a.art !== "gebunden" ? el("fieldset", {}, el("legend", {}, "Dauerauftrag"), zeile(dauerText(a), "ändern", { onclick: () => { D.close(); dauerauftrag(a); } })) : null,
    !neu && istAnlage(a) ? el("fieldset", {}, el("legend", {}, "Positionen"), pos.map((p) => zeile(el("span", {}, p.n), F(R.posWert(p, K)), { onclick: () => { D.close(); posBearb(a, p); } })), a.art === "depot" ? zeile("Nicht investiert", F2((R.restVon(a) || { w: 0 }).w), { onclick: () => { D.close(); restBearb(a); } }) : null, el("button", { type: "button", class: "text", onclick: () => { D.close(); posBearb(a, null); } }, "Position hinzufügen")) : null,
    !neu && istAnlage(a) && pos.length ? feld("Bisher total eingezahlt in CHF", e, "Wird nach heutigem Wert auf die Positionen verteilt. Damit rechnet die App deinen Gewinn.") : null], knopf("Speichern", () => {
    if (!n.value.trim()) return hinweis("Gib dem Konto eine Bezeichnung."); a.n = n.value.trim(); a.art = art.value; a.f = f;
    if (istAnlage(a)) { a.pos = a.pos || []; if (neu && a.art === "btc") a.pos.push({ id: neuId("p"), n: "Bitcoin", k: "btc", stk: 0, w: 0, d: R.tag(), soll: 0, einst: 0, ek: 0, seit: R.tag(), kf: [] }); const x = lies(e, -1), W = pos.map((p) => R.posWert(p, K)), s = W.reduce((q, v) => q + v, 0); if (!neu && x >= 0 && R.rund(x) !== R.rund(e0) && s > 0) pos.forEach((p, i) => { p.einst = R.rund(x * W[i] / s); }); }
    else { const w = lies(b, w0); if (w !== w0 || neu) R.standSetzen(a, w); a.zins = Math.max(0, lies(z)); }
    if (neu) S.konten.push(a); R.farbenVergeben(S); D.close(); sichern(); hinweis("Konto gespeichert."); if (neu && istAnlage(a) && !a.pos.length) posBearb(a, null);
  }), neu ? null : knopf("Konto löschen", () => { D.close(); frage("Konto löschen?", "«" + a.n + "» mit allen Positionen und geplanten Vorgängen wird gelöscht. Ziele, die nur auf diesem Konto liegen, auch.", "Löschen", () => { S.konten = S.konten.filter((x) => x !== a); S.ziele.forEach((z) => { z.teile = z.teile.filter((t) => t.k !== a.id); if (z.teile.length) z.konto = z.teile[0].k; }); S.ziele = S.ziele.filter((z) => z.teile.length); S.einmal = S.einmal.filter((x) => (x.von !== a.id && x.nach !== a.id) || (x.ok && x.von && x.nach)); S.einmal.forEach((x) => { if (x.von === a.id) x.von = ""; if (x.nach === a.id) x.nach = ""; }); S.konten.forEach((x) => { if (x.von === a.id) x.von = ""; }); S.budgets.forEach((x) => { if (x.konto === a.id) x.konto = ""; }); Object.keys(S.kon).forEach((k) => { if (S.kon[k] === a.id) S.kon[k] = ""; }); sichern(); }); }, "leise rotschrift"));
}
function budgetBearb(b) {
  const neu = !b, m = U.m; b = b || { id: neuId("b"), n: "", soll: [], nb: 0, reserve: 0, subs: [] };
  const n = ein({ value: b.n }), w = zahlEin(R.stufe(b.soll, m) || null, { placeholder: "0" }), nb = zahlEin(b.nb || null, { placeholder: "0" }), kt = kontoWahl(b.konto), ab = wahl([["ab", "ab " + mName(m)], ["nur", "nur im " + mName(m)]], "ab"), benutzt = (id) => Object.values(T).some((L) => L.some((x) => x.c === id)) || Object.values(S.regeln).includes(id);
  const Z = b.subs.map((s) => ({ ...s })), box = el("div", {}), male = () => box.replaceChildren(el("div", { class: "ks kk" }, el("span", {}, "Kategorie"), el("span", {}, "Limit (freiwillig)")), ...Z.map((s, i) => el("div", { class: "ks" }, ein({ value: s.n, maxlength: 50, "aria-label": "Kategorie", oninput: (e) => { s.n = e.target.value; } }), zahlEin(s.l || null, { placeholder: "–", "aria-label": "Limit", oninput: (e) => { s.l = Math.max(0, lies(e.target)); } }), benutzt(s.id) || (b.subs.some((q) => q.id === s.id) && Z.length === 1) ? el("span", {}) : el("button", { type: "button", class: "zu", "aria-label": "Kategorie entfernen", onclick: () => { Z.splice(i, 1); male(); } }, "×"))), el("button", { type: "button", class: "text", onclick: () => { Z.push({ id: neuId("s"), n: "", l: 0 }); male(); const L = box.querySelectorAll(".ks:not(.kk) input"); L[L.length - 2].focus(); } }, "Kategorie hinzufügen")); male();
  const D = blatt(neu ? "Budget hinzufügen" : b.n, [feld("Bezeichnung", n), feld("Budget pro Monat in CHF", w), feld("Gilt", ab), feld("Wird abgezogen von", kt, kontoHilfe), feld("Davon nie auf dem Kontoauszug", nb, "Zum Beispiel der Wertverlust beim Auto. Dieser Teil wird beim Vergleich abgezogen."), el("fieldset", {}, el("legend", {}, "Kategorien"), box)], knopf("Speichern", () => {
    if (!n.value.trim()) return hinweis("Gib dem Budget eine Bezeichnung."); const alt = R.stufe(b.soll, R.mPlus(m, 1)), v = Math.max(0, lies(w)); b.n = n.value.trim(); b.konto = kt.value; b.nb = Math.max(0, lies(nb));
    if (v !== R.stufe(b.soll, m)) { b.soll = R.stufeSetzen(b.soll, m, v); if (ab.value === "nur" && !b.soll.some((s) => s.ab === R.mPlus(m, 1))) b.soll = R.stufeSetzen(b.soll, R.mPlus(m, 1), alt); }
    b.subs = Z.filter((s) => s.n.trim()).slice(0, 40).map((s) => ({ ...s, n: s.n.trim() })); if (!b.subs.length) b.subs = [{ id: neuId("s"), n: b.n, l: 0 }]; if (neu) S.budgets.push(b); D.close(); sichern(); hinweis("Budget gespeichert.");
  }), neu || b.subs.some((s) => benutzt(s.id)) ? null : knopf("Budget löschen", () => { S.budgets = S.budgets.filter((x) => x !== b); D.close(); sichern(); }, "leise rotschrift"));
}
/* ---------- Seite: Mehr ---------- */
function sMehr() {
  const th = lese("fp_thema") || "dark", sp = lese("fp_sperre") || "10080", regeln = Object.keys(S.regeln).length, subs = R.subsVon(S), nm = (c) => { const b = subs[c]; return b ? b.subs.find((s) => s.id === c).n : { umb: "Umbuchung", ein: "Einnahme", lohn: "Lohn" }[c] || "gelöscht"; };
  return [el("div", { class: "raster" },
    teil("Sicherheit", "b6", null, feld("Automatisch abmelden, wenn die App nicht benutzt wird", wahl([["15", "nach 15 Minuten"], ["1440", "nach 1 Tag"], ["10080", "nach 7 Tagen"], ["0", "nie"]], sp, { onchange: (e) => { merke("fp_sperre", e.target.value); hinweis("Gilt für dieses Gerät."); } })), el("p", { class: "leise" }, "Beim Abmelden löscht die App alle Finanzdaten von diesem Gerät. In deinem Konto bleiben sie erhalten."), el("div", { class: "kn" }, knopf("Abmelden", abmelden))),
    altDaten ? teil("Alte Daten", "b6", null, el("p", { class: "leise" }, "Aus der Version 14 und älter liegt noch eine Kopie deiner damaligen Daten in Firebase. Die neue App braucht sie nicht."), el("div", { class: "kn" }, knopf("Alte Kopie löschen", () => frage("Alte Kopie löschen?", "Die Daten der App bis Version 14 werden endgültig gelöscht. Deine heutigen Daten bleiben.", "Endgültig löschen", () => { FB.loeschen(uid, "main").then(() => { altDaten = false; malen(); hinweis("Alte Kopie gelöscht."); }).catch(() => hinweis("Das Löschen hat nicht geklappt.")); }), "leise rotschrift"))) : null,
    teil("Darstellung", "b6", null, segmente([["dark", "Dunkel"], ["light", "Hell"], ["auto", "Wie das Gerät"]], th, (v) => { merke("fp_thema", v); thema(); malen(); }), zeile(el("span", {}, "Beginn der Entwicklung", el("small", {}, "Vorher zeigt die App keinen Verlauf")), tName(S.start), { onclick: startBearb })),
    teil("Gelernte Zuordnungen", "b6", null, regeln ? el("details", {}, el("summary", {}, regeln === 1 ? "1 Händler" : regeln + " Händler"), Object.keys(S.regeln).sort().map((k) => zeile(el("span", {}, k, el("small", {}, nm(S.regeln[k]))), "entfernen", { onclick: () => { delete S.regeln[k]; sichern(); } }))) : el("p", { class: "leise" }, "Wenn du eine Buchung umsortierst, merkt sich die App den Händler hier.")),
    teil("Daten", "b6", null, el("p", { class: "leise" }, "Die Sicherung enthält alle Beträge. Du kannst sie mit einem Passwort schützen. Lade sie nie bei GitHub hoch."), el("div", { class: "kn" }, knopf("Sicherung herunterladen", sicherungLaden, "leise"), dateiKnopf("Profil oder Sicherung laden", ".json,application/json", profilLaden, "leise"), knopf("Alle Daten löschen", () => frage("Alle Daten löschen?", "Konten, Budgets und alle Buchungen werden endgültig gelöscht. Lade vorher eine Sicherung herunter, wenn du sie behalten willst.", "Endgültig löschen", () => { const M = Object.keys(T); M.forEach((m) => { T[m] = []; }); S = R.pruefen(STANDARD); vorbereiten(); beides(...M); FB.loeschen(uid, "main").catch(() => {}); hinweis("Alle Daten gelöscht."); }), "leise rotschrift"))))];
}
/* Sicherung, auf Wunsch verschlüsselt (AES-256, Schlüssel aus dem Passwort mit 600'000 Runden PBKDF2). */
const b64 = (u) => { let s = ""; new Uint8Array(u).forEach((x) => { s += String.fromCharCode(x); }); return btoa(s); }, unb64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
async function schluesselAus(pw, salz) { return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: salz, iterations: 600000 }, await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]), { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]); }
const pwEin = () => ein({ type: "password", autocomplete: "new-password", maxlength: 200 });
function sicherungLaden() {
  const a = pwEin(), b = pwEin(), D = blatt("Sicherung herunterladen", [el("p", {}, "Ohne Passwort kann jeder die Datei lesen, der sie in die Hände bekommt."), feld("Passwort (freiwillig)", a, "Mindestens 10 Zeichen. Nimm nicht das Passwort deiner Anmeldung."), feld("Passwort wiederholen", b), el("p", { class: "leise" }, "Vergisst du dieses Passwort, lässt sich die Datei nicht mehr öffnen. Deine Daten in der App bleiben davon unberührt.")], knopf("Herunterladen", async () => {
    const pw = a.value; if (pw && pw.length < 10) return hinweis("Das Passwort braucht mindestens 10 Zeichen."); if (pw !== b.value) return hinweis("Die beiden Passwörter sind verschieden.");
    let t = JSON.stringify({ art: "finanzplaner", v: 1, ...S, buchungen: T }, null, 1); if (pw) { const salz = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)); t = JSON.stringify({ art: "finanzplaner-geschuetzt", v: 1, salz: b64(salz), iv: b64(iv), daten: b64(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await schluesselAus(pw, salz), new TextEncoder().encode(t))) }); }
    herunterladen("Finanzplaner-Sicherung-" + R.tag() + (pw ? "-geschuetzt" : "") + ".json", t); D.close();
  }));
}
function geschuetztOeffnen(o) {
  const a = ein({ type: "password", autocomplete: "off", maxlength: 200 }), D = blatt("Geschützte Sicherung", feld("Passwort der Sicherung", a), knopf("Öffnen", async () => { let t; try { t = new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(o.iv) }, await schluesselAus(a.value, unb64(o.salz)), unb64(o.daten))); } catch (e) { return hinweis("Das Passwort stimmt nicht oder die Datei ist beschädigt."); } D.close(); profilLaden([new Blob([t])]); }));
}
async function profilLaden([f]) {
  let o; try { if (f.size > 1.5e7) throw 0; o = JSON.parse(await f.text()); if (o && o.art === "finanzplaner-geschuetzt") return geschuetztOeffnen(o); if (!o || o.art !== "finanzplaner") throw 0; } catch (e) { return hinweis("Das ist kein Profil dieser App."); }
  const neu = R.pruefen(o), B = {}; if (!neu.budgets.length) neu.budgets = R.pruefen(STANDARD).budgets;
  if (o.buchungen && typeof o.buchungen === "object") Object.keys(o.buchungen).slice(0, 600).forEach((m) => { if (/^\d{4}-(0[1-9]|1[0-2])$/.test(m)) B[m] = R.txPruefen(o.buchungen[m]).filter((x) => x.d.startsWith(m)); });
  const los = () => { const alt = Object.keys(T); if (o.buchungen) { alt.forEach((m) => { T[m] = []; }); Object.assign(T, B); } S = neu; vorbereiten(); beides(...(o.buchungen ? new Set([...alt, ...Object.keys(B)]) : [])); offenHaupt = true; U.seite = "start"; malen(); hinweis("Daten geladen."); };
  if (S && S.konten.length) frage("Bestehende Daten ersetzen?", "Konten, Budgets und Sparplan werden durch die Datei ersetzt." + (o.buchungen ? " Auch alle Buchungen." : " Deine Buchungen bleiben."), "Ersetzen", los); else los();
}

/* ---------- Rahmen ---------- */
const SEITEN = { start: ["Übersicht", sStart, "M4 11l8-7 8 7v9h-5v-6H9v6H4z"], ausgaben: ["Ausgaben", sAusgaben, "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"], portfolio: ["Portfolio", sPortfolio, "M4 20V10h4v10zM10 20V4h4v16zM16 20v-7h4v7z"], zukunft: ["Zukunft", sZukunft, "M3 18c5 0 7-3 9-7s4-6 9-6M16 5h5v5"], mehr: ["Mehr", sMehr, "M4 7h16M4 12h16M4 17h16"] };
function geh(s) { U.seite = s; if (s === "ausgaben") U.m = R.monat(); U.filter = ""; malen(); scrollTo(0, 0); }
function malen() {
  if (!uid || !S) return; R.bewegungen(S, T);
  document.documentElement.classList.toggle("geheim", U.zu);
  $("inhalt").replaceChildren(...SEITEN[U.seite][1]().flat(9).filter(Boolean));
  $("nav").replaceChildren(el("div", { class: "logo" }, "Finanzplaner"), ...Object.entries(SEITEN).map(([k, [n, , d]]) => el("button", { type: "button", "aria-current": k === U.seite ? "page" : null, onclick: () => geh(k) }, sv("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, sv("path", { d })), el("span", {}, n))));
  const letzte = Object.values(K.inst).map((x) => x.t[x.t.length - 1]).sort().pop(), eigene = [...new Set(anlagen().flatMap((a) => a.pos).map((p) => p.k).filter(Boolean))], band0 = [...new Set([...eigene, "welt", "smi", "btc"])].filter((k) => K.inst[k] && K.inst[k].c.length > 1);
  $("kopf").replaceChildren(el("div", { class: "kopfz" }, el("h1", {}, SEITEN[U.seite][0]), el("span", { class: "kd" }, letzte ? "Kurse vom " + tName(letzte) : "Noch keine Kurse"), el("button", { type: "button", class: "auge", "aria-pressed": String(U.zu), onclick: () => { U.zu = !U.zu; merke("fp_zu", U.zu ? "1" : null); malen(); } }, U.zu ? "Beträge zeigen" : "Beträge verbergen")),
    band0.length ? el("div", { class: "kband", tabindex: 0, "aria-label": "Kurse" }, band0.map((k) => { const x = K.inst[k], c = x.c, t = (c[c.length - 1] / c[c.length - 2] - 1) * 100, A = R.ANLAGEN[k]; return el("span", {}, A.z, A.ref ? null : el("b", {}, zf(c[c.length - 1], c[c.length - 1] > 1000 ? 0 : 2)), el("em", { class: vz(t) }, VP(t, 2))); })) : null);
}
function thema() { const t = lese("fp_thema") || "dark"; if (t === "auto") delete document.documentElement.dataset.thema; else document.documentElement.dataset.thema = t; const hell = t === "light" || (t === "auto" && !matchMedia("(prefers-color-scheme: dark)").matches); document.querySelector("meta[name=theme-color]").content = hell ? "#ffffff" : "#111b2a"; }
function zeigen(x) { ["laden", "login", "start", "app"].forEach((i) => { $(i).hidden = i !== x; }); }
async function abmelden() { zu(); clearTimeout(uhr); schreiben(); zeigen("laden"); if (ende) ende(); uid = null; S = null; T = {}; merke("fp_kurse", null); merke("fp_aktiv", null); merke("fp_zu", null); try { await caches.delete("fp-geteilt"); await FB.abmelden(); } finally { location.reload(); } }
function abgelaufen() { const s = +(lese("fp_sperre") || 10080), t = +lese("fp_aktiv"); return s > 0 && t > 0 && Date.now() - t > s * 60000; }
function aktiv() { if (!uid) return; if (abgelaufen()) return abmelden(); merke("fp_aktiv", String(Date.now())); }

async function kurseLaden() {
  try { K = R.kursePruefen(JSON.parse(lese("fp_kurse") || "null")); } catch (e) { /* noch nichts gespeichert */ }
  for (const u of KURSE) { try { const r = await fetch(u, { cache: "no-cache", credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(9000) }); if (!r.ok) continue; const k = R.kursePruefen(await r.json()); if (!Object.keys(k.inst).length) continue; if (k.stand >= K.stand) { K = k; merke("fp_kurse", JSON.stringify(k)); } break; } catch (e) { /* nächste Quelle */ } }
  kurseGeladen = true; vorbereiten(); malen(); steuerAuffrischen(); setTimeout(faelligBuchen, 1200);
}
let wartend = null, altDaten = false;
function datenDa(o, meta) {
  /* Eigene Änderungen nicht nochmals einlesen, und nie mitten in einer Eingabe. */
  if (!meta.cache) { if (!vomServer) setTimeout(faelligBuchen, 1500); vomServer = true; }
  if (offenHaupt || offeneTx.size || (S && (meta.offen || !meta.anders))) return;
  if (S && document.querySelector("dialog")) { wartend = [o, meta]; return; }
  /* Leer nur glauben, wenn der Server es bestätigt. Sonst könnte ein Start ohne Internet echte Daten überschreiben. */
  if (!o.neu && !S) { if (meta.cache) { $("laden").firstElementChild.textContent = "Warte auf Internetverbindung"; return; } zeigen("start"); return; }
  if (o.neu) S = R.pruefen(o.neu); altDaten = !!o.main;
  T = {}; Object.keys(o).forEach((k) => { if (/^tx-\d{4}-\d{2}$/.test(k)) T[k.slice(3)] = R.txPruefen(o[k].tx); });
  vorbereiten();
  if ($("app").hidden) { zeigen("app"); malen(); kurseLaden().then(geteiltes); } else malen();
}
function fehlerText(e) { const c = e && e.code; return c === "auth/too-many-requests" ? "Zu viele Versuche. Warte ein paar Minuten." : c === "auth/network-request-failed" ? "Keine Verbindung zum Internet." : "E-Mail oder Passwort stimmt nicht."; }

/* Nicht in fremden Seiten anzeigen lassen (Schutz vor untergeschobenen Klicks). */
if (window.top !== window.self) document.body.replaceChildren();
else {
  thema();
  $("formular").addEventListener("submit", async (e) => { e.preventDefault(); const k = $("anmelden"); k.disabled = true; $("meldung").textContent = ""; try { await FB.anmelden($("mail").value.trim(), $("pw").value); merke("fp_aktiv", String(Date.now())); $("pw").value = ""; } catch (x) { $("meldung").textContent = fehlerText(x); } k.disabled = false; });
  $("vergessen").addEventListener("click", async () => { const m = $("mail").value.trim(); if (!m) { $("meldung").textContent = "Trage zuerst deine E-Mail ein."; return; } try { await FB.passwortVergessen(m); } catch (x) { if (x.code === "auth/network-request-failed") { $("meldung").textContent = fehlerText(x); return; } } $("meldung").textContent = "Falls es ein Konto mit dieser Adresse gibt, ist eine E-Mail unterwegs."; });
  $("leer").addEventListener("click", () => { S = R.pruefen(STANDARD); vorbereiten(); zeigen("app"); sichern(); kurseLaden(); });
  $("profil").append(...profilKnopf().flat()); $("profil").addEventListener("change", () => { const w = setInterval(() => { if (S) { clearInterval(w); zeigen("app"); malen(); kurseLaden(); } }, 100); setTimeout(() => clearInterval(w), 8000); });
  $("raus").addEventListener("click", abmelden);
  geteiltesAufraeumen();
  FB.beiAnmeldung((u) => {
    if (!u) { uid = null; zeigen("login"); return; }
    if (abgelaufen()) { uid = u.uid; abmelden(); return; }
    uid = u.uid; aktiv(); ende = FB.hoeren(uid, datenDa, () => { band("Zugriff auf die Datenbank abgelehnt. Prüfe die Datenbankregeln in Firebase."); if (!S) { zeigen("laden"); $("laden").firstElementChild.textContent = "Keine Daten geladen"; } });
  });
  let t0 = 0; ["pointerdown", "keydown"].forEach((x) => addEventListener(x, () => { if (Date.now() - t0 > 20000) { t0 = Date.now(); aktiv(); } }, { passive: true }));
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { aktiv(); setTimeout(faelligBuchen, 2500); if (uid && S && kurseGeladen && Date.now() - Date.parse(K.stand || 0) > 72e6) kurseLaden(); } });
  setInterval(() => { if (uid && abgelaufen()) abmelden(); }, 30000); setInterval(() => { if (!document.hidden) faelligBuchen(); }, 6e5);
  addEventListener("pagehide", () => { if (offenHaupt || offeneTx.size) schreiben(); });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}
