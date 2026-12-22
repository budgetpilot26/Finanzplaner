/* APP: Bildschirm und Bedienung.
   Alle Texte werden als Text eingesetzt, nie als HTML. So kann ein manipulierter Kontoauszug keinen Code einschleusen. */
import { starten } from "./firebase.js";
import * as R from "./rechnen.js";
import { einordnen, schluessel, csvZeilen, spalten, buchungen, istKreditkarte, entziffern, betrag } from "./regeln.js";

/* Diese Angaben sind nicht geheim. Geschützt wird über Anmeldung und Datenbankregeln. */
const FB = starten({
  apiKey: "AIzaSyApm_qGr0MC00JMIEZATQLYvDyX7ZubW7Q",
  authDomain: "finanzplaner-da1de.firebaseapp.com",
  projectId: "finanzplaner-da1de"
});
const KURSE = ["https://raw.githubusercontent.com/budgetpilot26/Finanzplaner/HEAD/kurse.json", "kurse.json"];

const STANDARD = { v: 1, konten: [], lohn: [], einmal: [], ziele: [], regeln: {}, verlauf: {}, max3a: { max: 7258, neben: 0 }, annahmen: { r: 5, jahre: 10, teuerung: 0 },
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
const U = { seite: "start", m: R.monat(), zeit: 6, offen: new Set(), extra: 0, jahr: null, kauf: null, zu: lese("fp_zu") === "1" };
function lese(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function merke(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* privates Fenster */ } }

/* ---------- Bausteine ---------- */
const NS = "http://www.w3.org/2000/svg";
function setzen(e, p, kinder) {
  Object.entries(p || {}).forEach(([k, v]) => {
    if (v === null || v === undefined || v === false) return;
    if (k === "class") e.setAttribute("class", v);
    else if (k === "css") Object.entries(v).forEach(([a, b]) => e.style.setProperty(a, b));
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (["value", "checked", "disabled", "open", "selected", "multiple"].includes(k)) e[k] = v;
    else e.setAttribute(k, v === true ? "" : v);
  });
  kinder.flat(9).forEach((c) => { if (c !== null && c !== undefined && c !== false && c !== "") e.append(c.nodeType ? c : document.createTextNode(String(c))); });
  return e;
}
const el = (t, p, ...c) => setzen(document.createElement(t), p, c);
const sv = (t, p, ...c) => setzen(document.createElementNS(NS, t), p, c);
const $ = (id) => document.getElementById(id);

const zf = (n, d) => new Intl.NumberFormat("de-CH", { minimumFractionDigits: d, maximumFractionDigits: d }).format(Math.abs(n) < .5 * 10 ** -d ? 0 : n);
const F = (n) => (U.zu ? "•••" : zf(n, 0));
const F2 = (n) => (U.zu ? "•••" : zf(n, 2));
const V = (n, f = F) => (n > 0 ? "+" : "") + f(n);
const P = (n, d = 1) => zf(n, d) + " %";
const VP = (n, d = 1) => (n > 0 ? "+" : "") + P(n, d);
const MO = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const mName = (m) => MO[+m.slice(5) - 1] + " " + m.slice(0, 4);
const mKurz = (m) => MO[+m.slice(5) - 1].slice(0, 3);
const tName = (d) => +d.slice(8) + ". " + MO[+d.slice(5, 7) - 1] + (d.slice(0, 4) === R.tag().slice(0, 4) ? "" : " " + d.slice(0, 4));
const neuId = (p) => p + Array.from(crypto.getRandomValues(new Uint8Array(6)), (x) => x.toString(36)).join("").slice(0, 9);
const farbe = (a) => "var(--f-" + a.art + ")";
const konto = (id) => S.konten.find((a) => a.id === id);
const lesbar = (n) => (n === null || n === undefined ? "" : String(R.rund(n)));

function hinweis(t) { const e = $("hinweis"); e.textContent = t; e.classList.add("an"); clearTimeout(hinweis.u); hinweis.u = setTimeout(() => e.classList.remove("an"), 4200); }
const knopf = (t, f, art) => el("button", { type: "button", class: "k " + (art || ""), onclick: f }, t);
const feld = (t, e, hilfe) => el("label", { class: "feld" }, el("span", {}, t), e, hilfe && el("small", {}, hilfe));
const ein = (p) => el("input", Object.assign({ type: "text", autocomplete: "off", maxlength: 90 }, p));
const zahlEin = (v, p) => ein(Object.assign({ inputmode: "decimal", value: v === null ? "" : lesbar(v), class: "zahl", maxlength: 16 }, p));
const wahl = (L, v, p) => el("select", p, L.map(([a, b]) => el("option", { value: a, selected: a === v }, b)));
const lies = (e, leer = 0) => { const v = betrag(e.value); return isNaN(v) ? leer : v; };
const teil = (titel, ...c) => el("section", {}, titel && el("h2", {}, titel), c);
const zeile = (l, r, p) => el(p && p.onclick ? "button" : "div", Object.assign({ class: "z", type: p && p.onclick ? "button" : null }, p), el("span", { class: "zl" }, l), el("span", { class: "zr" }, r));
const punkt = (a) => el("i", { class: "punkt", css: { background: farbe(a) } });
const kopf = (...c) => el("header", { class: "held" }, c);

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
function sichern(...monate) { if (!monate.length) offenHaupt = true; monate.forEach((m) => offeneTx.add(m)); clearTimeout(uhr); uhr = setTimeout(schreiben, 300); malen(); }
const beides = (...m) => { sichern(...m); offenHaupt = true; };
function schreiben() {
  if (!uid || !S) return; const L = [];
  if (offenHaupt) { offenHaupt = false; L.push(FB.schreiben(uid, "neu", JSON.parse(JSON.stringify(S)))); }
  offeneTx.forEach((m) => { L.push(T[m] && T[m].length ? FB.schreiben(uid, "tx-" + m, { tx: T[m] }) : FB.loeschen(uid, "tx-" + m)); }); offeneTx.clear();
  Promise.all(L).then(() => band("")).catch((e) => band(e && e.code === "permission-denied" ? "Speichern abgelehnt. Prüfe die Datenbankregeln in Firebase (Anleitung Schritt 3)." : "Speichern hat nicht geklappt. Prüfe deine Internetverbindung."));
}
function band(t) { const b = $("band"); b.textContent = t; b.hidden = !t; }
function schnappschuss() {
  if (!S || !S.konten.length || !kurseGeladen) return;
  const w = R.rund(R.vermoegen(S, K).total), h = R.tag();
  if (S.verlauf[h] !== w) { S.verlauf[h] = w; offenHaupt = true; clearTimeout(uhr); uhr = setTimeout(schreiben, 1500); }
}

/* ---------- Diagramme ---------- */
function diagramm(hoehe, malt) {
  const box = el("div", { class: "dia" }); let w0 = 0;
  new ResizeObserver(() => { const w = Math.round(box.clientWidth); if (w && w !== w0) { w0 = w; box.replaceChildren(malt(w, hoehe)); } }).observe(box);
  return box;
}
function achse(max) { const roh = max / 4.2, z = 10 ** Math.floor(Math.log10(roh || 1)), s = [1, 2, 2.5, 5, 10].find((q) => q * z >= roh) * z, L = []; for (let v = s; v < max; v += s) L.push(v); return L; }
const kurzZahl = (n) => (U.zu ? "" : n >= 1e6 ? zf(n / 1e6, n % 1e6 ? 1 : 0) + " Mio." : n >= 1e4 ? zf(n / 1e3, 0) + "k" : zf(n, 0));
function finger(svg, w, n, zeigen) {
  const f = (e) => { const r = svg.getBoundingClientRect(); zeigen(Math.max(0, Math.min(n - 1, Math.round((e.clientX - r.left) / r.width * (n - 1))))); };
  svg.addEventListener("pointermove", f); svg.addEventListener("pointerdown", f); svg.addEventListener("pointerleave", () => zeigen(null));
}
/* Schichten: jedes Konto ist eine Schicht, die Farben sind in der ganzen App gleich. */
function schichten(p, anzeige) {
  const Z = p.konten.map((a, i) => ({ a, r: p.reihen[i] })).filter((x) => R.ARTEN[x.a.art].zaehlt && Math.max(...x.r) > 1), n = p.monate.length, max = Math.max(...p.total, 1) * 1.04;
  return diagramm(250, (w, h) => {
    const u = h - 22, X = (i) => i / (n - 1) * w, Y = (v) => u - v / max * (u - 8), svg = sv("svg", { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: "img", "aria-label": "Vermögen bis " + p.monate[n - 1].slice(0, 4) });
    achse(max).forEach((v) => svg.append(sv("line", { x1: 0, x2: w, y1: Y(v), y2: Y(v), class: "gitter" })));
    const st = n > 120 ? 6 : n > 60 ? 3 : 1, idx = []; for (let i = 0; i < n; i += st) idx.push(i); if (idx[idx.length - 1] !== n - 1) idx.push(n - 1);
    let unten = Array(n).fill(0);
    Z.forEach((x) => { const oben = unten.map((v, i) => v + Math.max(x.r[i], 0)); svg.append(sv("path", { class: "schicht", d: "M" + idx.map((i) => X(i).toFixed(1) + " " + Y(oben[i]).toFixed(1)).join("L") + "L" + idx.slice().reverse().map((i) => X(i).toFixed(1) + " " + Y(unten[i]).toFixed(1)).join("L") + "Z", css: { fill: farbe(x.a) } })); unten = oben; });
    achse(max).forEach((v) => svg.append(sv("text", { x: 6, y: Y(v) - 4, class: "marke" }, kurzZahl(v))));
    const j0 = +p.monate[0].slice(0, 4), j1 = +p.monate[n - 1].slice(0, 4), s = Math.max(1, Math.ceil((j1 - j0) / Math.max(3, Math.floor(w / 80))));
    for (let j = j0 + s; j <= j1; j += s) { const i = p.monate.indexOf(j + "-01"); if (i > 0 && X(i) < w - 14 && X(i) > 14) svg.append(sv("text", { x: X(i), y: h - 5, class: "unten" }, j)); }
    const strich = sv("line", { y1: 0, y2: u, class: "strich" }); svg.append(strich);
    finger(svg, w, n, (i) => { strich.setAttribute("x1", X(i ?? n - 1)); strich.setAttribute("x2", X(i ?? n - 1)); strich.classList.toggle("an", i !== null); anzeige(i ?? n - 1); });
    return svg;
  });
}
function linie(L, anzeige, hoehe = 170) {
  const w0 = L.map((x) => x.w), a = Math.min(...w0), b = Math.max(...w0), pad = (b - a) * .12 || b * .02 || 1, n = L.length;
  return diagramm(hoehe, (w, h) => {
    const u = h - 22, X = (i) => (n > 1 ? i / (n - 1) * w : w / 2), Y = (v) => 6 + (u - 10) * (1 - (v - a + pad) / (b - a + 2 * pad)), svg = sv("svg", { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: "img", "aria-label": "Verlauf" }), pf = L.map((x, i) => X(i).toFixed(1) + " " + Y(x.w).toFixed(1)).join("L");
    [a, b].forEach((v) => svg.append(sv("line", { x1: 0, x2: w, y1: Y(v), y2: Y(v), class: "gitter" })));
    svg.append(sv("path", { d: "M" + pf + `L${w} ${u}L0 ${u}Z`, class: "fuell" }), sv("path", { d: "M" + pf, class: "linie" }));
    if (b > a) { svg.append(sv("text", { x: 6, y: Y(b) - 4 < 12 ? Y(b) + 13 : Y(b) - 4, class: "marke" }, F(b)), sv("text", { x: w - 4, y: Y(a) + 14, class: "marke r" }, F(a))); }
    svg.append(sv("text", { x: 0, y: h - 5, class: "unten l" }, tName(L[0].t)), sv("text", { x: w, y: h - 5, class: "unten r" }, tName(L[n - 1].t)));
    const strich = sv("line", { y1: 0, y2: u, class: "strich" }), kr = sv("circle", { r: 4.5, class: "kreis" }); svg.append(strich, kr);
    const z = (i) => { const j = i ?? n - 1; [["x1"], ["x2"]].forEach(([q]) => strich.setAttribute(q, X(j))); strich.classList.toggle("an", i !== null); kr.setAttribute("cx", Math.min(Math.max(X(j), 5), w - 5)); kr.setAttribute("cy", Y(L[j].w)); anzeige(i); };
    finger(svg, w, n, z); z(null); return svg;
  });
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
  const v = R.vermoegen(S, K), z = v.zeilen.filter((x) => R.ARTEN[x.a.art].zaehlt), res = v.zeilen.filter((x) => !R.ARTEN[x.a.art].zaehlt), jetzt = R.monat(), b = R.monatsbild(S, T[jetzt] || [], jetzt);
  const VL = Object.keys(S.verlauf).sort(), anf = VL.filter((d) => d < jetzt).pop() || VL[0], diff = anf && anf !== R.tag() ? v.total - S.verlauf[anf] : null;
  if (!S.konten.length) return [kopf(el("h1", {}, "Übersicht")), teil("Noch keine Konten", el("p", {}, "Lade dein Finanzprofil oder lege dein erstes Konto an."), profilKnopf(), knopf("Konto anlegen", () => kontoBearb(null), "leise"))];
  const vor = R.mPlus(jetzt, -1), alt = S.konten.filter((a) => !R.ARTEN[a.art].anlage).map((a) => a.d).sort()[0], aufg = [];
  if (S.lohn.length && Object.keys(T).length && !(T[vor] || []).length) aufg.push(["Kontoauszug " + MO[+vor.slice(5) - 1] + " fehlt noch", "Einlesen", importStart]);
  if (alt && alt < jetzt + "-01") aufg.push(["Kontostände zuletzt am " + tName(alt), "Aktualisieren", kontoStaende]);
  if (z.some((x) => x.w < -.5)) aufg.push(["Ein Kontostand ist negativ", "Prüfen", kontoStaende]);
  const nx = R.naechstes(S, K, 5), pr = b.soll > 0 ? b.ist / b.soll * 100 : 0;
  return [kopf(el("div", { class: "hz" }, el("h1", {}, "Gesamtvermögen"), el("button", { type: "button", class: "auge", "aria-pressed": String(U.zu), onclick: () => { U.zu = !U.zu; merke("fp_zu", U.zu ? "1" : null); malen(); } }, U.zu ? "Beträge zeigen" : "Beträge verbergen")),
    el("div", { class: "gross" }, F(v.total), el("small", {}, "CHF")),
    diff !== null ? el("p", {}, V(diff) + " seit " + tName(anf)) : el("p", {}, "Stand " + tName(R.tag())),
    v.total > 0 ? el("div", { class: "bandlage", role: "img", "aria-label": z.map((x) => x.a.n + " " + P(x.w / v.total * 100, 0)).join(", ") }, z.filter((x) => x.w > 0).map((x) => el("i", { css: { "flex-grow": x.w / v.total * 1000, background: farbe(x.a) } }))) : null),
    aufg.length ? el("section", { class: "aufgaben" }, aufg.map(([t, k, f]) => el("div", { class: "z" }, el("span", { class: "zl" }, t), knopf(k, f, "klein")))) : null,
    el("div", { class: "spalten" },
      teil("Konten", z.map((x) => zeile([punkt(x.a), el("span", {}, x.a.n, x.w > 0 && v.total > 0 ? el("small", {}, P(x.w / v.total * 100, 0)) : null)], F(x.w), { onclick: () => (R.ARTEN[x.a.art].anlage ? geh("portfolio") : kontoBearb(x.a)) })),
        res.map((x) => zeile([punkt(x.a), el("span", {}, x.a.n, el("small", {}, "nicht mitgezählt, gehört dem Steueramt"))], F(x.w), { onclick: () => kontoBearb(x.a) })),
        el("div", { class: "kn" }, knopf("Kontostände aktualisieren", kontoStaende), knopf("Konto hinzufügen", () => kontoBearb(null), "leise"))),
      el("div", {},
        teil("Ausgaben im " + MO[+jetzt.slice(5) - 1], el("div", { class: "paar" }, el("b", {}, F(b.ist)), el("span", {}, b.soll ? "von " + F(b.soll) : "noch kein Budget")), balken(pr), el("p", { class: "leise" }, b.soll ? (b.soll >= b.ist ? F(b.soll - b.ist) + " übrig" : F(b.ist - b.soll) + " über Budget") : "Lege unter Ausgaben fest, wie viel du pro Monat ausgeben willst."), knopf("Ausgaben ansehen", () => geh("ausgaben"), "leise")),
        nx.length ? teil("Als Nächstes", nx.map((x) => zeile(el("span", {}, x.n, el("small", {}, mName(x.m))), F(x.b)))) : null,
        VL.length > 1 ? (() => { const a = el("p", { class: "leise" }), L = VL.map((t) => ({ t, w: S.verlauf[t] })); return teil("Verlauf", a, linie(L, (i) => { a.textContent = i === null ? "Gesamtwert an den Tagen, an denen du die App geöffnet hast" : tName(L[i].t) + ": " + F(L[i].w); })); })() : null))];
}
const balken = (pr) => el("div", { class: "bal" + (pr > 100.5 ? " ueber" : "") }, el("i", { css: { width: Math.min(100, Math.max(0, pr)) + "%" } }));
const profilKnopf = () => dateiKnopf("Finanzprofil laden", ".json,application/json", profilLaden);
function dateiKnopf(t, accept, f, art, mehrere) { const i = el("input", { type: "file", accept, multiple: !!mehrere, class: "versteckt", tabindex: -1, "aria-hidden": "true", onchange: () => { const L = [...i.files]; i.value = ""; if (L.length) f(L); } }); return [i, knopf(t, () => i.click(), art)]; }

/* ---------- Seite: Ausgaben ---------- */
function sAusgaben() {
  const m = U.m, tx = T[m] || [], b = R.monatsbild(S, tx, m), jetzt = R.monat(), M = Array.from({ length: 6 }, (_, i) => { const q = R.mPlus(m > R.mPlus(jetzt, -5) && m <= jetzt ? jetzt : m, i - 5), x = R.monatsbild(S, T[q] || [], q); return { m: q, ist: x.ist, soll: x.soll }; });
  const wechsel = (n) => { U.m = R.mPlus(m, n); malen(); }, unk = tx.filter((x) => !istBekannt(x.c));
  const gruppe = (id, name, rechts, unterzeile, inhalt, leiste) => el("details", { open: U.offen.has(id), ontoggle: (e) => { if (e.target.open) U.offen.add(id); else U.offen.delete(id); } }, el("summary", {}, el("span", { class: "zl" }, el("span", {}, name)), el("span", { class: "zr" }, rechts), leiste, unterzeile && el("small", {}, unterzeile)), inhalt());
  const uebrig = (x) => { const d = R.rund(x.soll - x.ist); return (x.soll ? (d >= 0 ? F(d) + " übrig" : F(-d) + " über Budget") : x.ist ? "kein Budget festgelegt" : "kein Budget") + (x.nb ? ", " + F(x.nb) + " Wertverlust nicht mitgerechnet" : ""); };
  const eink = tx.filter((x) => ["lohn", "ein"].includes(x.c)), umb = tx.filter((x) => x.c === "umb"), rest = R.rund((b.ein || b.lohn) - b.ist);
  return [kopf(el("div", { class: "hz" }, el("h1", {}, "Ausgaben"), el("div", { class: "wechsel" }, el("button", { type: "button", "aria-label": "Monat zurück", onclick: () => wechsel(-1) }, "‹"), el("b", {}, mName(m)), el("button", { type: "button", "aria-label": "Monat vor", onclick: () => wechsel(1) }, "›"))),
    el("div", { class: "gross" }, F(b.ist), el("small", {}, b.soll ? "von " + F(b.soll) + " CHF" : "CHF")), balken(b.soll ? b.ist / b.soll * 100 : 0),
    el("p", {}, b.soll ? (b.ist <= b.soll ? F(b.soll - b.ist) + " bleiben in diesem Monat" : F(b.ist - b.soll) + " über dem Budget") : "Für diesen Monat ist kein Budget festgelegt")),
    el("div", { class: "leiste" }, dateiKnopf("Auszug einlesen (CSV)", ".csv,.txt,text/csv,text/plain", importLesen, "", true), knopf("Von Hand erfassen", () => txBearb(null), "leise")),
    unk.length ? el("section", { class: "aufgaben" }, el("div", { class: "z" }, el("span", { class: "zl" }, unk.length === 1 ? "1 Buchung ist noch nicht zugeordnet" : unk.length + " Buchungen sind noch nicht zugeordnet"), knopf("Zuordnen", () => zuordnen(m), "klein"))) : null,
    el("div", { class: "spalten" },
      teil("Budgets", b.B.map((x) => { const L = tx.filter((q) => x.b.subs.some((s) => s.id === q.c));
        return gruppe(x.b.id, x.b.n, [F(x.ist), x.soll ? el("small", {}, " / " + F(x.soll)) : null], x.b.reserve ? "zählt nicht zum Monatsbudget" : uebrig(x), () => [
          x.b.subs.filter((s) => b.sub[s.id]).map((s) => el("div", { class: "z sub" }, el("span", { class: "zl" }, s.n), el("span", { class: "zr" }, F2(b.sub[s.id])))), txListe(L), el("div", { class: "kn" }, knopf("Budget ändern", () => budgetBearb(x.b), "leise klein"))], x.b.reserve ? null : balken(x.soll ? x.ist / x.soll * 100 : 0)); }),
        unk.length ? gruppe("unk", "Noch nicht zugeordnet", F(b.unklar), null, () => txListe(unk)) : null,
        el("div", { class: "kn" }, knopf("Budget hinzufügen", () => budgetBearb(null), "leise"))),
      el("div", {}, teil("Letzte Monate", saeulen(M, (q) => { U.m = q; malen(); }), el("p", { class: "leise" }, "Der Strich zeigt dein Budget. Tippe auf einen Monat, um ihn zu öffnen.")),
        !(b.ein || b.lohn) ? null : teil("Was übrig bleibt", zeile(b.ein ? "Einnahmen" : "Lohn (geplant)", F(b.ein || b.lohn)), zeile("Ausgaben", F(-b.ist)), S.konten.filter((a) => R.stufe(a.plan, m) > 0).map((a) => zeile([punkt(a), el("span", {}, a.n + " (geplant)")], F(-R.stufe(a.plan, m)))), el("div", { class: "z summe" }, el("span", { class: "zl" }, "Rest"), el("span", { class: "zr" }, F(rest - S.konten.reduce((s, a) => s + Math.max(R.stufe(a.plan, m), 0), 0))))),
        eink.length || umb.length ? teil(null, eink.length ? gruppe("ein", "Einnahmen", F(b.ein), null, () => txListe(eink)) : null, umb.length ? gruppe("umb", "Umbuchungen und Sparen", String(umb.length), "zählen nicht als Ausgabe", () => txListe(umb)) : null) : null))];
}
const istBekannt = (c) => ["lohn", "ein", "umb"].includes(c) || !!R.subsVon(S)[c];
const txListe = (L) => L.slice().sort((a, b) => b.d.localeCompare(a.d)).map((x) => zeile(el("span", {}, x.t, el("small", {}, tName(x.d))), F2(x.b), { class: "z tx", onclick: () => txBearb(x) }));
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
      if (neu || x.m) { const w = lies(b), dd = d.value; if (!(w > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(dd)) return hinweis("Trage Betrag und Datum ein."); const inc = ["ein", "lohn"].includes(k.value), y = { i: x ? x.i : neuId("h"), d: dd, b: inc || (pos && !neu) ? w : -w, t: t.value.trim() || "Von Hand erfasst", c: k.value, m: 1 }, M = new Set([dd.slice(0, 7)]); if (x) { const a = x.d.slice(0, 7); T[a] = T[a].filter((q) => q.i !== x.i); M.add(a); } (T[dd.slice(0, 7)] = T[dd.slice(0, 7)] || []).push(y); U.m = dd.slice(0, 7); D.close(); sichern(...M); return hinweis("Gespeichert."); }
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
    D.forEach((f) => { f.L = buchungen(f.Z, f.sp, f.karte); f.L.forEach((x) => { if (da.has(x.i)) { doppelt++; return; } da.add(x.i); x.c = einordnen(x.t, x.b, S.regeln, subs); x.m = 0; if (f.karte && x.b > 0 && x.c === "ein") x.c = "unk"; neu.push(x); }); });
    const zahl = (f) => neu.filter(f).length, unk = neu.filter((x) => x.c === "unk"); B = buendelFelder(buendel(unk));
    inhalt.replaceChildren(...[
      D.map((f) => el("div", { class: "datei" }, el("b", {}, f.n), el("small", {}, f.L.length ? f.L.length + " Buchungen" : "Keine Buchungen gefunden. Ordne die Spalten zu."),
        f.sp.aus < 0 ? el("div", { class: "seg" }, [[false, "Bankkonto"], [true, "Kreditkarte"]].map(([v, t]) => el("button", { type: "button", "aria-pressed": String(f.karte === v), onclick: () => { f.karte = v; rechne(); } }, t))) : null,
        !f.L.length || f.auf ? spaltenWahl(f, rechne) : el("button", { type: "button", class: "text", onclick: () => { f.auf = 1; rechne(); } }, "Spalten anpassen"))),
      neu.length ? el("div", { class: "bilanz" }, zeile("Ausgaben, automatisch zugeordnet", String(zahl((x) => !["unk", "umb", "ein", "lohn"].includes(x.c)))), zahl((x) => ["ein", "lohn"].includes(x.c)) ? zeile("Einnahmen", String(zahl((x) => ["ein", "lohn"].includes(x.c)))) : null, zahl((x) => x.c === "umb") ? zeile("Umbuchungen, zählen nicht", String(zahl((x) => x.c === "umb"))) : null, doppelt ? zeile("Schon vorhanden, übersprungen", String(doppelt)) : null, unk.length ? zeile("Noch unklar", String(unk.length)) : null) : doppelt ? el("p", {}, "Alle " + doppelt + " Buchungen sind schon vorhanden.") : null,
      B.length ? [el("h3", {}, "Wozu gehören diese?"), el("p", { class: "leise" }, "Du kannst das auch später machen. Die App merkt sich deine Wahl."), B.map((x) => x.e)] : null].flat(9).filter(Boolean));
    ok.disabled = !neu.length; ok.textContent = neu.length ? neu.length + " Buchungen übernehmen" : "Nichts zu übernehmen";
  };
  ok.addEventListener("click", () => { if (!neu.length) return; uebernehmen(B); const M = new Set(); neu.forEach((x) => { const m = x.d.slice(0, 7); (T[m] = T[m] || []).push({ i: x.i, d: x.d, b: x.b, t: x.t, c: x.c, m: 0 }); M.add(m); }); U.m = [...M].sort().pop(); U.seite = "ausgaben"; const n = neu.length; neu = []; d.close(); beides(...M); scrollTo(0, 0); hinweis(n + " Buchungen übernommen."); });
  rechne();
}
function spaltenWahl(f, neu) {
  const H = [["-1", "Keine"]].concat(f.sp.H.map((h, i) => [String(i), h || "Spalte " + (i + 1)])), w = (t, v, g) => feld(t, wahl(H, String(v), { onchange: (e) => { g(+e.target.value); f.auf = 1; neu(); } }));
  return el("div", { class: "raster" }, w("Datum", f.sp.d, (v) => { f.sp.d = v; }), w("Text", f.sp.t.length ? f.sp.t[0] : -1, (v) => { f.sp.t = v < 0 ? [] : [v]; }), w("Betrag", f.sp.a, (v) => { f.sp.a = v; f.sp.aus = f.sp.ein = -1; }));
}
async function geteiltes() {
  if (!new URLSearchParams(location.search).has("geteilt")) return; history.replaceState(null, "", "./");
  try { const c = await caches.open("fp-geteilt"), L = []; for (const r of await c.keys()) { const a = await c.match(r); L.push(new File([await a.blob()], decodeURIComponent(a.headers.get("x-name") || "Auszug.csv"))); } await caches.delete("fp-geteilt"); if (L.length) importLesen(L); } catch (e) { hinweis("Die geteilte Datei konnte nicht gelesen werden."); }
}

/* ---------- Seite: Portfolio ---------- */
function sPortfolio() {
  const A = S.konten.filter((a) => R.ARTEN[a.art].anlage), alle = A.flatMap((a) => a.pos), tot = A.reduce((s, a) => s + R.kontoWert(a, K), 0);
  if (!A.length) return [kopf(el("h1", {}, "Portfolio")), teil("Noch keine Anlagen", el("p", {}, "Lege ein Depot, eine Säule 3a oder Bitcoin an."), knopf("Konto anlegen", () => kontoBearb(null)))];
  const hv = R.kursVerlauf(alle, K, (() => { const d = new Date(); d.setMonth(d.getMonth() - U.zeit); return R.tag(d); })()), les = el("p", {}), tagN = A.flatMap((a) => a.pos).reduce((s, p) => { const x = K.inst[p.k]; if (!x || x.c.length < 2) return s; return s + R.posWert(p, K) * (1 - x.c[x.c.length - 2] / x.c[x.c.length - 1]); }, 0);
  const letzte = Object.values(K.inst).map((x) => x.t[x.t.length - 1]).sort().pop(), d0 = hv.length > 1 ? hv[hv.length - 1].w - hv[0].w : 0, L = R.laender(S, K), bt = R.btcAnteil(S, K);
  const grund = hv.length > 1 ? VP(d0 / hv[0].w * 100) + " in " + (U.zeit === 12 ? "einem Jahr" : U.zeit === 1 ? "einem Monat" : U.zeit + " Monaten") + ", gerechnet mit deinen heutigen Beständen" : "";
  return [kopf(el("h1", {}, "Portfolio"), el("div", { class: "gross" }, F(tot), el("small", {}, "CHF")), el("p", {}, letzte ? V(tagN) + " am letzten Handelstag, Kurse vom " + tName(letzte) : "Es sind noch keine Kurse geladen")),
    !letzte ? el("section", { class: "aufgaben" }, el("p", {}, "Sobald der Kursautomat bei GitHub gelaufen ist, bewegen sich die Werte. Bis dahin gelten deine eingegebenen Beträge.")) : null,
    hv.length > 1 ? teil("Entwicklung", el("div", { class: "seg" }, [[1, "1 Monat"], [6, "6 Monate"], [12, "1 Jahr"]].map(([n, t]) => el("button", { type: "button", "aria-pressed": String(U.zeit === n), onclick: () => { U.zeit = n; malen(); } }, t))), linie(hv, (i) => { les.textContent = i === null ? grund : tName(hv[i].t) + ": " + F(hv[i].w); }, 190), les) : null,
    el("div", { class: "spalten" }, el("div", {}, A.map((a) => kontoTeil(a))),
      el("div", {},
        L.t > 0 ? teil("Länder", el("p", { class: "leise" }, "Depot und Säule 3a zusammen, geschätzt nach den Indizes"), Object.keys(R.LAENDER).map((q) => el("div", { class: "land" }, zeile(R.LAENDER[q], P(L.o[q] / L.t * 100, 0)), el("div", { class: "bal" }, el("i", { css: { width: L.o[q] / L.t * 100 + "%" } }))))) : null,
        A.filter((a) => a.art === "depot" && a.pos.some((p) => p.soll > 0)).map(kaufTeil),
        A.some((a) => a.art === "btc") ? teil("Bitcoin-Grenze", el("div", { class: "paar" }, el("b", {}, P(bt)), el("span", {}, "deines Vermögens, Grenze 5 %")), balken(bt / 5 * 100), el("p", { class: "leise" }, bt > 8 ? "Über 8 %. Nach deiner Regel schichtest du Gewinne ins ETF-Depot um." : bt > 5 ? "Über deiner Grenze von 5 %. Kaufe vorerst nicht nach." : "Im grünen Bereich.")) : null))];
}
function kontoTeil(a) {
  const w = R.kontoWert(a, K), sollS = a.pos.reduce((s, p) => s + p.soll, 0), mit = a.pos.filter((p) => p.einst > 0 && R.posWert(p, K) > 0), e = mit.reduce((s, p) => s + p.einst, 0), g = mit.reduce((s, p) => s + R.posWert(p, K), 0) - e, st = Math.max(...a.pos.map((p) => p.soll), 1);
  return teil([punkt(a), a.n, el("span", { class: "rechts" }, F(w))],
    e ? el("p", { class: g >= 0 ? "gut" : "schlecht" }, V(g) + " (" + VP(g / e * 100) + ") gegenüber den " + F(e) + " eingezahlt") : null,
    a.pos.slice().sort((x, y) => R.posWert(y, K) - R.posWert(x, K) || y.soll - x.soll).map((p) => { const x = R.posWert(p, K), ist = w > 0 ? x / w * 100 : 0, k = K.inst[p.k], t = k && k.c.length > 1 ? (k.c[k.c.length - 1] / k.c[k.c.length - 2] - 1) * 100 : null;
      return el("button", { type: "button", class: "pos", onclick: () => posBearb(a, p) }, zeile(p.n, F(x)), el("span", { class: "unterz" }, el("span", {}, (p.stk !== null ? zf(p.stk, p.k === "btc" ? 6 : Number.isInteger(p.stk) ? 0 : 3) + (p.k === "btc" ? " BTC" : " Stück") : "Wert vom " + tName(p.d) + (k ? ", seither nach Index geschätzt" : "")) + (a.pos.length > 1 ? ", " + P(ist, 0) + (p.soll ? " (Ziel " + P(p.soll, 0) + ")" : "") : "")), t !== null && x > 0 ? el("span", { class: t >= 0 ? "gut" : "schlecht" }, VP(t, 2)) : null),
        p.soll && sollS ? el("span", { class: "zielb" }, el("i", { css: { width: Math.min(ist, 100) + "%", background: farbe(a) } }), el("em", { css: { left: Math.min(p.soll, 99.5) + "%" } })) : null); }),
    el("div", { class: "kn" }, a.art === "s3a" ? knopf("Werte aktualisieren", kontoStaende, "klein") : knopf("Kauf erfassen", () => kauf(a), "klein"), knopf("Position hinzufügen", () => posBearb(a, null), "leise klein"), knopf("Konto", () => kontoBearb(a), "leise klein")));
}
function kaufTeil(a) {
  const plan = R.stufe(a.plan, R.mPlus(R.monat(), 1)) || (a.plan.find((s) => s.ab > R.monat()) || {}).b || 500, erg = el("div", {}), inp = zahlEin(U.kauf ?? plan);
  const r = () => { U.kauf = lies(inp); const x = R.kaufplan(a, K, U.kauf); erg.replaceChildren(...(!x ? [el("p", { class: "leise" }, "Dafür braucht es Kurse für alle Positionen mit Ziel.")] : [...x.P.map((q) => zeile(el("span", {}, q.p.n, el("small", {}, "1 Anteil kostet " + F2(q.kurs))), q.n ? q.n + " Stück" : "nichts")), el("p", { class: "leise" }, F(x.rest) + " bleiben für den nächsten Monat.")])); };
  inp.addEventListener("input", r); r(); return teil("Nächster Kauf bei " + a.n.split(" ")[0], el("p", { class: "leise" }, "So kommst du mit ganzen Anteilen am nächsten an deine Zielaufteilung."), feld("Betrag in CHF", inp), erg);
}
function kauf(a) {
  if (!a.pos.length) return posBearb(a, null);
  const p = wahl(a.pos.map((x) => [x.id, x.n]), a.pos[0].id), n = zahlEin(null, { placeholder: a.art === "btc" ? "0.001" : "0", maxlength: 14 }), b = zahlEin(null, { placeholder: "0.00" }), von = wahl([["", "Nicht abziehen"]].concat(S.konten.filter((x) => x.art === "bar").map((x) => [x.id, x.n])), "");
  const D = blatt("Kauf erfassen", [feld("Was", p), feld(a.art === "btc" ? "Menge in BTC" : "Anzahl Anteile", n), feld("Bezahlt in CHF, mit Gebühren", b), feld("Bezahlt von", von)], knopf("Kauf speichern", () => {
    const q = a.pos.find((x) => x.id === p.value), st = parseFloat(n.value.replace(",", ".")), z = lies(b); if (!(st > 0) || !(z > 0)) return hinweis("Trage Anzahl und Betrag ein.");
    if (q.stk === null) { q.w = R.posWert(q, K) + z; q.d = R.tag(); } else { if (!q.stk && q.einst === null) q.einst = 0; q.stk = +(q.stk + st).toFixed(8); } q.einst = q.einst === null ? null : R.rund(q.einst + z); q.ek = z / st;
    const v = konto(von.value); if (v) { v.b = R.rund(v.b - z); } D.close(); sichern(); hinweis("Kauf gespeichert.");
  }));
}
function posBearb(a, p) {
  const neu = !p; p = p || { id: neuId("p"), n: "", k: a.art === "btc" ? "btc" : "", stk: a.art === "s3a" ? null : 0, w: 0, d: R.tag(), soll: 0, einst: null, ek: 0 };
  const n = ein({ value: p.n }), k = wahl([["", "Keiner, Wert von Hand"]].concat(Object.entries(R.ANLAGEN).map(([i, x]) => [i, x.n + (x.ref ? " (Vergleich)" : "")])), p.k), art = wahl([["stk", "Anzahl Anteile"], ["w", "Betrag in CHF"]], p.stk === null ? "w" : "stk"), menge = ein({ value: p.stk === null ? "" : String(p.stk), inputmode: "decimal", class: "zahl" }), w = zahlEin(R.rund(R.posWert(p, K))), e = zahlEin(p.einst, { placeholder: "unbekannt" }), s = zahlEin(p.soll), fm = feld("Anzahl Anteile", menge), fw = feld("Heutiger Wert in CHF", w), z = () => { fm.hidden = art.value !== "stk"; fw.hidden = art.value === "stk"; };
  art.addEventListener("change", z); z();
  const w0 = w.value, D = blatt(neu ? "Position hinzufügen" : p.n, [feld("Name", n), feld("Kurs folgt", k, "3a-Fonds haben keinen Börsenkurs. Wähle den passenden Index."), feld("Erfasst als", art), fm, fw, feld("Total eingezahlt in CHF", e, "Damit rechnet die App Gewinn und Verlust."), feld("Ziel in Prozent des Kontos", s)], knopf("Speichern", () => {
    if (!n.value.trim()) return hinweis("Gib der Position einen Namen."); p.n = n.value.trim(); const kw = k.value !== p.k; p.k = k.value;
    if (art.value === "stk") p.stk = Math.max(0, parseFloat(menge.value.replace(/['’]/g, "").replace(",", ".")) || 0); else if (p.stk !== null || w.value !== w0 || neu || kw) { p.stk = null; p.w = Math.max(0, lies(w)); p.d = R.tag(); }
    p.einst = e.value.trim() ? Math.max(0, lies(e)) : null; p.soll = Math.min(100, Math.max(0, lies(s))); if (neu) a.pos.push(p); D.close(); sichern(); hinweis("Position gespeichert.");
  }), neu ? null : knopf("Entfernen", () => { D.close(); frage("Position entfernen?", "«" + p.n + "» wird aus " + a.n + " gelöscht.", "Entfernen", () => { a.pos = a.pos.filter((x) => x !== p); sichern(); }); }, "leise rotschrift"));
}

/* ---------- Seite: Zukunft ---------- */
function sZukunft() {
  const an = S.annahmen, o = { r: an.r, jahre: an.jahre, teuerung: an.teuerung, extra: U.extra }, p = R.prognose(S, K, o), n = p.total.length - 1, gr = el("div", { class: "gross" }), un = el("p", {}), leg = el("div", { class: "legende" });
  if (!S.konten.length) return [kopf(el("h1", {}, "Zukunft")), teil("Noch keine Konten", profilKnopf())];
  const Z = p.konten.map((a, i) => ({ a, r: p.reihen[i], e: el("span", { class: "zr" }) })).filter((x) => R.ARTEN[x.a.art].zaehlt && Math.max(...x.r) > 1);
  const zeig = (i) => { gr.replaceChildren(F(p.total[i]), el("small", {}, "CHF")); un.textContent = (i === n ? "Ende " : "") + mName(p.monate[i]) + (i ? ", davon " + F(p.eigen[i]) + " eigenes Geld und " + F(p.total[i] - p.eigen[i]) + " Rendite" : ""); Z.forEach((x) => { x.e.textContent = F(x.r[i]); }); };
  leg.append(...Z.map((x) => el("div", { class: "z" }, el("span", { class: "zl" }, punkt(x.a), el("span", {}, x.a.n)), x.e))); zeig(n);
  un.textContent = un.textContent.replace(/^Ende /, "Im ");
  const seg = (L, v, f) => el("div", { class: "seg" }, L.map(([a, t]) => el("button", { type: "button", "aria-pressed": String(a === v), onclick: () => { f(a); sichern(); } }, t)));
  const hor = [5, 10, 20, 39], enden = [1, 3, 5, 10, 20, 39].map((j) => ({ j, w: [2, 5, 8].map((r) => R.prognose(S, K, { ...o, r, jahre: j }).total.pop()) }));
  const ex = el("input", { type: "range", min: -500, max: 1500, step: 50, value: U.extra, "aria-label": "Mehr oder weniger sparen pro Monat" }), exT = el("b", {}, V(U.extra)); ex.addEventListener("input", () => { exT.textContent = V(+ex.value); }); ex.addEventListener("change", () => { U.extra = +ex.value; malen(); });
  const j3 = String(+R.monat().slice(0, 4) + (+R.monat().slice(5) > 10 ? 1 : 0)), a3 = R.plan3a(S, j3);
  return [kopf(el("h1", {}, "Zukunft"), gr, un), teil(null, schichten(p, (i) => { zeig(i); if (i === n) un.textContent = un.textContent.replace(/^Ende /, "Im "); }), leg),
    el("div", { class: "spalten" },
      el("div", {}, teil("Annahmen", el("span", { class: "fl" }, "Zeitraum"), seg(hor.map((j) => [j, j + " Jahre"]), an.jahre, (j) => { an.jahre = j; }), el("span", { class: "fl" }, "Rendite pro Jahr auf Depot und Säule 3a"), seg([[2, "2 %"], [5, "5 %"], [8, "8 %"]], an.r, (r) => { an.r = r; }), el("span", { class: "fl" }, "Kaufkraft"), seg([[0, "Ohne Teuerung"], [1, "1 % Teuerung abziehen"]], an.teuerung, (t) => { an.teuerung = t; }), el("label", { class: "regler" }, el("span", {}, "Monatlich mehr oder weniger sparen ", exT), ex)),
        teil("Drei Szenarien", el("div", { class: "tw" }, el("table", {}, el("thead", {}, el("tr", {}, ["Zeit", "2 %", "5 %", "8 %"].map((t) => el("th", { scope: "col" }, t)))), el("tbody", {}, enden.map((x) => el("tr", {}, el("th", { scope: "row" }, x.j === 1 ? "1 Jahr" : x.j + " Jahre"), x.w.map((w) => el("td", {}, F(w)))))))), el("p", { class: "leise" }, "Eine Rechnung, keine Vorhersage. Börsen schwanken stark, einzelne Jahre können deutlich im Minus liegen. Bitcoin zählt ohne Rendite, die Pensionskasse fehlt."))),
      el("div", {}, teil("Ziele", S.ziele.map((z) => { const x = R.zielMonat(S, K, z); return el("button", { type: "button", class: "pos", onclick: () => zielBearb(z) }, zeile(z.n, F(x ? x.w : 0) + " / " + F(z.b)), balken(x && z.b ? Math.min(100, x.w / z.b * 100) : 0), el("span", { class: "unterz" }, !x ? "Konto fehlt" : x.da ? "Erreicht" : x.m ? "Mit deinem Sparplan im " + mName(x.m) + " erreicht" : "Mit dem heutigen Sparplan nicht erreicht")); }),
          a3.max && S.konten.some((a) => a.art === "s3a") ? el("button", { type: "button", class: "pos", onclick: max3a }, zeile("Säule 3a im Jahr " + j3 + " eingeplant", F(a3.s) + " / " + F(a3.max)), balken(a3.s / a3.max * 100), el("span", { class: "unterz" }, a3.s > a3.max + 1 ? F2(a3.s - a3.max) + " über dem Maximum, bitte die letzte Rate kürzen" : a3.s < a3.max - 1 ? F(a3.max - a3.s) + " wären noch möglich" : "Maximum genau ausgeschöpft")) : null, el("div", { class: "kn" }, knopf("Ziel hinzufügen", () => zielBearb(null), "leise"))),
        teil("Sparplan", el("p", { class: "leise" }, "Betrag im nächsten Monat. Tippe, um Raten zu ändern."), zeile("Lohn", F(R.stufe(S.lohn, R.mPlus(R.monat(), 1))), { onclick: lohnBearb }), S.konten.map((a) => zeile([punkt(a), el("span", {}, a.n, stufenText(a.plan))], F(R.stufe(a.plan, R.mPlus(R.monat(), 1))), { onclick: () => kontoBearb(a) }))),
        teil("Einmalige Vorgänge", S.einmal.slice().sort((x, y) => x.m.localeCompare(y.m)).map((e) => zeile(el("span", {}, e.n || "Vorgang", el("small", {}, mName(e.m) + ", " + ((konto(e.von) || {}).n || "von aussen") + " an " + ((konto(e.nach) || {}).n || "Ausgabe"))), F(e.b), { onclick: () => einmalBearb(e) })), el("div", { class: "kn" }, knopf("Vorgang hinzufügen", () => einmalBearb(null), "leise")))))];
}
const stufenText = (L) => { const n = (L || []).filter((s) => s.ab > R.mPlus(R.monat(), 1)).sort((a, b) => a.ab.localeCompare(b.ab))[0]; return n ? el("small", {}, "ab " + mName(n.ab) + ": " + F(n.b)) : null; };
function stufenFeld(L, titel) {
  const box = el("div", { class: "stufen" }), Z = L.map((s) => ({ ...s }));
  const m = () => box.replaceChildren(el("span", { class: "fl" }, titel), ...Z.map((s, i) => el("div", { class: "stufe" }, el("input", { type: "month", value: s.ab, "aria-label": "Ab Monat", onchange: (e) => { s.ab = e.target.value; } }), zahlEin(s.b, { "aria-label": "Betrag", oninput: (e) => { s.b = lies(e.target); } }), el("button", { type: "button", class: "zu", "aria-label": "Zeile entfernen", onclick: () => { Z.splice(i, 1); m(); } }, "×"))), el("button", { type: "button", class: "text", onclick: () => { Z.push({ ab: Z.length ? R.mPlus(Z[Z.length - 1].ab || R.monat(), 1) : R.mPlus(R.monat(), 1), b: 0 }); m(); } }, "Betrag ab Monat hinzufügen"));
  m(); return { box, wert: () => Z.filter((s) => /^\d{4}-\d{2}$/.test(s.ab)).sort((a, b) => a.ab.localeCompare(b.ab)) };
}
const monatEin = (v) => el("input", { type: "month", value: v });
function lohnBearb() { const s = stufenFeld(S.lohn, "Nettolohn pro Monat"), D = blatt("Lohn", s.box, knopf("Speichern", () => { S.lohn = s.wert(); D.close(); sichern(); })); }
function max3a() { const m = zahlEin(S.max3a.max), n = zahlEin(S.max3a.neben), D = blatt("Säule 3a", [feld("Maximalbetrag pro Jahr", m), feld("Davon an andere 3a-Verträge", n, "Zum Beispiel die Prämie der Risikoversicherung.")], knopf("Speichern", () => { S.max3a = { max: Math.max(0, lies(m)), neben: Math.max(0, lies(n)) }; D.close(); sichern(); })); }
function zielBearb(z) { const neu = !z; z = z || { id: neuId("z"), n: "", konto: (S.konten[0] || {}).id || "", b: 0 }; const n = ein({ value: z.n }), k = wahl(S.konten.map((a) => [a.id, a.n]), z.konto), b = zahlEin(z.b || null), D = blatt(neu ? "Ziel hinzufügen" : "Ziel ändern", [feld("Name", n), feld("Konto", k), feld("Zielbetrag in CHF", b)], knopf("Speichern", () => { if (!(lies(b) > 0)) return hinweis("Trage einen Zielbetrag ein."); z.n = n.value.trim() || "Ziel"; z.konto = k.value; z.b = lies(b); if (neu) S.ziele.push(z); D.close(); sichern(); }), neu ? null : knopf("Löschen", () => { S.ziele = S.ziele.filter((x) => x !== z); D.close(); sichern(); }, "leise rotschrift")); }
function einmalBearb(e) { const neu = !e; e = e || { id: neuId("e"), m: R.mPlus(R.monat(), 1), n: "", b: 0, von: "", nach: "" }; const K0 = S.konten.map((a) => [a.id, a.n]), n = ein({ value: e.n }), m = monatEin(e.m), b = zahlEin(e.b || null), v = wahl([["", "Von aussen (z. B. Bonus)"]].concat(K0), e.von), z = wahl([["", "Ausgabe"]].concat(K0), e.nach), D = blatt(neu ? "Einmaliger Vorgang" : "Vorgang ändern", [feld("Bezeichnung", n), feld("Monat", m), feld("Betrag in CHF", b), feld("Von", v), feld("Nach", z)], knopf("Speichern", () => { if (!(lies(b) > 0) || !/^\d{4}-\d{2}$/.test(m.value) || (!v.value && !z.value)) return hinweis("Trage Monat, Betrag und mindestens ein Konto ein."); Object.assign(e, { n: n.value.trim(), m: m.value, b: lies(b), von: v.value, nach: z.value }); if (neu) S.einmal.push(e); D.close(); sichern(); }), neu ? null : knopf("Löschen", () => { S.einmal = S.einmal.filter((x) => x !== e); D.close(); sichern(); }, "leise rotschrift")); }

/* ---------- Konten und Budgets ändern ---------- */
function kontoStaende() {
  const L = []; const g = S.konten.filter((a) => a.art !== "btc" || a.pos.length).map((a) => {
    if (!R.ARTEN[a.art].anlage) { const e = zahlEin(a.b); L.push(() => { a.b = lies(e, a.b); a.d = R.tag(); }); return el("label", { class: "stand" }, el("span", {}, punkt(a), a.n), e); }
    const P0 = a.pos.filter((p) => p.stk === null || a.art !== "depot"); if (!P0.length) return null;
    return el("fieldset", {}, el("legend", {}, punkt(a), a.n), P0.map((p) => { if (p.stk !== null) { const e = ein({ value: String(p.stk), inputmode: "decimal", class: "zahl" }); L.push(() => { const v = parseFloat(e.value.replace(",", ".")); if (v >= 0) p.stk = v; }); return el("label", { class: "stand" }, el("span", {}, p.n + (p.k === "btc" ? " (BTC)" : " (Stück)")), e); } const e = zahlEin(R.rund(R.posWert(p, K))), v0 = e.value; L.push(() => { if (e.value !== v0) { p.w = Math.max(0, lies(e, p.w)); p.d = R.tag(); } }); return el("label", { class: "stand" }, el("span", {}, p.n), e); }));
  });
  const D = blatt("Kontostände aktualisieren", [el("p", {}, "Trage ein, was heute auf deinen Konten steht. Einmal im Monat genügt."), g], knopf("Stände speichern", () => { L.forEach((f) => f()); D.close(); sichern(); schnappschuss(); hinweis("Kontostände gespeichert."); }));
}
function kontoBearb(a) {
  const neu = !a; a = a || { id: neuId("k"), n: "", art: "bar", b: 0, zins: 0, d: R.tag(), plan: [] };
  const n = ein({ value: a.n }), art = wahl(Object.entries(R.ARTEN).map(([k, x]) => [k, x.n]), a.art), b = zahlEin(a.b || 0), z = zahlEin(a.zins || 0), s = stufenFeld(a.plan, "Monatlich einzahlen"), fb = feld("Kontostand in CHF", b), fz = feld("Zins in Prozent pro Jahr", z), m = () => { const an = !!R.ARTEN[art.value].anlage; fb.hidden = fz.hidden = an; }; art.addEventListener("change", m); m();
  const D = blatt(neu ? "Konto hinzufügen" : a.n, [feld("Name", n), neu ? feld("Art", art) : null, fb, fz, s.box], knopf("Speichern", () => { if (!n.value.trim()) return hinweis("Gib dem Konto einen Namen."); a.n = n.value.trim(); a.art = art.value; a.plan = s.wert(); if (R.ARTEN[a.art].anlage) { a.pos = a.pos || []; if (neu && a.art === "btc") a.pos.push({ id: neuId("p"), n: "Bitcoin", k: "btc", stk: 0, w: 0, d: R.tag(), soll: 0, einst: 0, ek: 0 }); } else { const w = lies(b, a.b); if (w !== a.b || neu) { a.b = w; a.d = R.tag(); } a.zins = Math.max(0, lies(z)); } if (neu) S.konten.push(a); D.close(); sichern(); hinweis("Konto gespeichert."); }),
    neu ? null : knopf("Konto löschen", () => { D.close(); frage("Konto löschen?", "«" + a.n + "» mit allen Positionen, Zielen und geplanten Vorgängen wird gelöscht.", "Löschen", () => { S.konten = S.konten.filter((x) => x !== a); S.ziele = S.ziele.filter((x) => x.konto !== a.id); S.einmal = S.einmal.filter((x) => x.von !== a.id && x.nach !== a.id); sichern(); }); }, "leise rotschrift"));
}
function budgetBearb(b) {
  const neu = !b, m = U.m; b = b || { id: neuId("b"), n: "", soll: [], nb: 0, reserve: 0, subs: [] };
  const n = ein({ value: b.n }), w = zahlEin(R.stufe(b.soll, m) || null, { placeholder: "0" }), nb = zahlEin(b.nb || null, { placeholder: "0" }), ab = wahl([["ab", "ab " + mName(m)], ["nur", "nur im " + mName(m)]], "ab"), sub = ein({ placeholder: "z. B. Geschenke", maxlength: 50 }), benutzt = Object.values(T).some((L) => L.some((x) => b.subs.some((s) => s.id === x.c)));
  const D = blatt(neu ? "Budget hinzufügen" : b.n, [feld("Name", n), feld("Budget pro Monat in CHF", w), feld("Gilt", ab), feld("Davon nie auf dem Kontoauszug", nb, "Zum Beispiel der Wertverlust beim Auto. Dieser Teil wird beim Vergleich abgezogen."), neu ? null : feld("Neue Kategorie in diesem Budget", sub)], knopf("Speichern", () => {
    if (!n.value.trim()) return hinweis("Gib dem Budget einen Namen."); const alt = R.stufe(b.soll, R.mPlus(m, 1)), v = Math.max(0, lies(w)); b.n = n.value.trim(); b.nb = Math.max(0, lies(nb));
    if (v !== R.stufe(b.soll, m)) { b.soll = R.stufeSetzen(b.soll, m, v); if (ab.value === "nur") { if (!b.soll.some((s) => s.ab === R.mPlus(m, 1))) b.soll = R.stufeSetzen(b.soll, R.mPlus(m, 1), alt); } }
    if (neu) { b.subs.push({ id: neuId("s"), n: b.n }); S.budgets.push(b); } else if (sub.value.trim()) b.subs.push({ id: neuId("s"), n: sub.value.trim() });
    D.close(); sichern(); hinweis("Budget gespeichert.");
  }), neu || benutzt ? null : knopf("Budget löschen", () => { S.budgets = S.budgets.filter((x) => x !== b); D.close(); sichern(); }, "leise rotschrift"));
}

/* ---------- Seite: Mehr ---------- */
function sMehr() {
  const th = lese("fp_thema") || "auto", sp = lese("fp_sperre") || "10080", regeln = Object.keys(S.regeln).length, subs = R.subsVon(S), nm = (c) => { const b = subs[c]; return b ? b.subs.find((s) => s.id === c).n : { umb: "Umbuchung", ein: "Einnahme", lohn: "Lohn" }[c] || "gelöscht"; };
  return [kopf(el("h1", {}, "Mehr")), el("div", { class: "spalten" },
    el("div", {}, teil("Sicherheit", feld("Automatisch abmelden, wenn die App nicht benutzt wird", wahl([["15", "nach 15 Minuten"], ["1440", "nach 1 Tag"], ["10080", "nach 7 Tagen"], ["0", "nie"]], sp, { onchange: (e) => { merke("fp_sperre", e.target.value); hinweis("Gilt für dieses Gerät."); } })), el("p", { class: "leise" }, "Beim Abmelden löscht die App alle Finanzdaten von diesem Gerät. In deinem Konto bleiben sie erhalten."), knopf("Abmelden", abmelden)),
      teil("Darstellung", el("div", { class: "seg" }, [["auto", "Automatisch"], ["light", "Hell"], ["dark", "Dunkel"]].map(([v, t]) => el("button", { type: "button", "aria-pressed": String(th === v), onclick: () => { merke("fp_thema", v === "auto" ? null : v); thema(); malen(); } }, t))))),
    el("div", {}, teil("Gelernte Zuordnungen", regeln ? el("details", {}, el("summary", {}, el("span", { class: "zl" }, regeln === 1 ? "1 Händler" : regeln + " Händler")), Object.keys(S.regeln).sort().map((k) => zeile(el("span", {}, k, el("small", {}, nm(S.regeln[k]))), "entfernen", { class: "z tx", onclick: () => { delete S.regeln[k]; sichern(); } }))) : el("p", { class: "leise" }, "Wenn du eine Buchung umsortierst, merkt sich die App den Händler hier.")),
      teil("Daten", el("p", { class: "leise" }, "Die Sicherung ist nicht verschlüsselt. Bewahre sie an einem sicheren Ort auf und lade sie nie bei GitHub hoch."), knopf("Sicherung herunterladen", () => herunterladen("Finanzplaner-Sicherung-" + R.tag() + ".json", JSON.stringify({ art: "finanzplaner", v: 1, ...S, buchungen: T }, null, 1)), "leise"), dateiKnopf("Profil oder Sicherung laden", ".json,application/json", profilLaden, "leise"), knopf("Alle Daten löschen", () => frage("Alle Daten löschen?", "Konten, Budgets und alle Buchungen werden endgültig gelöscht. Lade vorher eine Sicherung herunter, wenn du sie behalten willst.", "Endgültig löschen", () => { const M = Object.keys(T); M.forEach((m) => { T[m] = []; }); S = R.pruefen(STANDARD); beides(...M); hinweis("Alle Daten gelöscht."); }), "leise rotschrift"))))];
}
async function profilLaden([f]) {
  let o; try { if (f.size > 1e7) throw 0; o = JSON.parse(await f.text()); if (!o || o.art !== "finanzplaner") throw 0; } catch (e) { return hinweis("Das ist kein Profil dieser App."); }
  const neu = R.pruefen(o), B = {}; if (!neu.budgets.length) neu.budgets = R.pruefen(STANDARD).budgets;
  if (o.buchungen && typeof o.buchungen === "object") Object.keys(o.buchungen).slice(0, 600).forEach((m) => { if (/^\d{4}-(0[1-9]|1[0-2])$/.test(m)) B[m] = R.txPruefen(o.buchungen[m]).filter((x) => x.d.startsWith(m)); });
  const los = () => { const alt = Object.keys(T); if (o.buchungen) { alt.forEach((m) => { T[m] = []; }); Object.assign(T, B); } S = neu; beides(...(o.buchungen ? new Set([...alt, ...Object.keys(B)]) : [])); offenHaupt = true; U.seite = "start"; malen(); schnappschuss(); hinweis("Daten geladen."); };
  if (S && S.konten.length) frage("Bestehende Daten ersetzen?", "Konten, Budgets und Sparplan werden durch die Datei ersetzt." + (o.buchungen ? " Auch alle Buchungen." : " Deine Buchungen bleiben."), "Ersetzen", los); else los();
}

/* ---------- Rahmen ---------- */
const SEITEN = { start: ["Übersicht", sStart, "M4 11l8-7 8 7v9h-5v-6H9v6H4z"], ausgaben: ["Ausgaben", sAusgaben, "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"], portfolio: ["Portfolio", sPortfolio, "M4 20V10h4v10zM10 20V4h4v16zM16 20v-7h4v7z"], zukunft: ["Zukunft", sZukunft, "M3 18c5 0 7-3 9-7s4-6 9-6M16 5h5v5"], mehr: ["Mehr", sMehr, "M4 7h16M4 12h16M4 17h16"] };
function geh(s) { U.seite = s; if (s === "ausgaben") U.m = R.monat(); malen(); scrollTo(0, 0); }
function malen() {
  if (!uid || !S) return;
  $("inhalt").replaceChildren(...SEITEN[U.seite][1]().flat(9).filter(Boolean));
  $("nav").replaceChildren(...Object.entries(SEITEN).map(([k, [n, , d]]) => el("button", { type: "button", "aria-current": k === U.seite ? "page" : null, onclick: () => geh(k) }, sv("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, sv("path", { d })), el("span", {}, n))));
}
function thema() { const t = lese("fp_thema"); if (t) document.documentElement.dataset.thema = t; else delete document.documentElement.dataset.thema; }
function zeigen(x) { ["laden", "login", "start", "app"].forEach((i) => { $(i).hidden = i !== x; }); }
async function abmelden() { zu(); clearTimeout(uhr); schreiben(); zeigen("laden"); if (ende) ende(); uid = null; S = null; T = {}; merke("fp_kurse", null); merke("fp_aktiv", null); merke("fp_zu", null); try { await caches.delete("fp-geteilt"); await FB.abmelden(); } finally { location.reload(); } }
function abgelaufen() { const s = +(lese("fp_sperre") || 10080), t = +lese("fp_aktiv"); return s > 0 && t > 0 && Date.now() - t > s * 60000; }
function aktiv() { if (!uid) return; if (abgelaufen()) return abmelden(); merke("fp_aktiv", String(Date.now())); }

async function kurseLaden() {
  try { K = R.kursePruefen(JSON.parse(lese("fp_kurse") || "null")); } catch (e) { /* noch nichts gespeichert */ }
  for (const u of KURSE) { try { const r = await fetch(u, { cache: "no-cache", credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(9000) }); if (!r.ok) continue; const k = R.kursePruefen(await r.json()); if (!Object.keys(k.inst).length) continue; if (k.stand >= K.stand) { K = k; merke("fp_kurse", JSON.stringify(k)); } break; } catch (e) { /* nächste Quelle */ } }
  kurseGeladen = true; malen(); schnappschuss();
}
let wartend = null;
function datenDa(o, meta) {
  /* Eigene Änderungen nicht nochmals einlesen, und nie mitten in einer Eingabe. */
  if (offenHaupt || offeneTx.size || (S && (meta.offen || !meta.anders))) return;
  if (S && document.querySelector("dialog")) { wartend = [o, meta]; return; }
  /* Leer nur glauben, wenn der Server es bestätigt. Sonst könnte ein Start ohne Internet echte Daten überschreiben. */
  if (!o.neu && !S) { if (meta.cache) { $("laden").firstElementChild.textContent = "Warte auf Internetverbindung"; return; } zeigen("start"); return; }
  if (o.neu) S = R.pruefen(o.neu);
  T = {}; Object.keys(o).forEach((k) => { if (/^tx-\d{4}-\d{2}$/.test(k)) T[k.slice(3)] = R.txPruefen(o[k].tx); });
  if ($("app").hidden) { zeigen("app"); malen(); kurseLaden(); geteiltes(); } else malen();
}
function fehlerText(e) { const c = e && e.code; return c === "auth/too-many-requests" ? "Zu viele Versuche. Warte ein paar Minuten." : c === "auth/network-request-failed" ? "Keine Verbindung zum Internet." : "E-Mail oder Passwort stimmt nicht."; }

/* Nicht in fremden Seiten anzeigen lassen (Schutz vor untergeschobenen Klicks). */
if (window.top !== window.self) document.body.replaceChildren();
else {
  thema();
  $("formular").addEventListener("submit", async (e) => { e.preventDefault(); const k = $("anmelden"); k.disabled = true; $("meldung").textContent = ""; try { await FB.anmelden($("mail").value.trim(), $("pw").value); merke("fp_aktiv", String(Date.now())); $("pw").value = ""; } catch (x) { $("meldung").textContent = fehlerText(x); } k.disabled = false; });
  $("vergessen").addEventListener("click", async () => { const m = $("mail").value.trim(); if (!m) { $("meldung").textContent = "Trage zuerst deine E-Mail ein."; return; } try { await FB.passwortVergessen(m); } catch (x) { if (x.code === "auth/network-request-failed") { $("meldung").textContent = fehlerText(x); return; } } $("meldung").textContent = "Falls es ein Konto mit dieser Adresse gibt, ist eine E-Mail unterwegs."; });
  $("leer").addEventListener("click", () => { S = R.pruefen(STANDARD); zeigen("app"); sichern(); kurseLaden(); });
  $("profil").append(...profilKnopf().flat()); $("profil").addEventListener("change", () => { const w = setInterval(() => { if (S) { clearInterval(w); zeigen("app"); malen(); kurseLaden(); } }, 100); setTimeout(() => clearInterval(w), 8000); });
  $("raus").addEventListener("click", abmelden);
  FB.beiAnmeldung((u) => {
    if (!u) { uid = null; zeigen("login"); return; }
    if (abgelaufen()) { uid = u.uid; abmelden(); return; }
    uid = u.uid; aktiv(); ende = FB.hoeren(uid, datenDa, () => { band("Zugriff auf die Datenbank abgelehnt. Prüfe die Datenbankregeln in Firebase."); if (!S) { zeigen("laden"); $("laden").firstElementChild.textContent = "Keine Daten geladen"; } });
  });
  let t0 = 0; ["pointerdown", "keydown"].forEach((x) => addEventListener(x, () => { if (Date.now() - t0 > 20000) { t0 = Date.now(); aktiv(); } }, { passive: true }));
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { aktiv(); if (uid && S && kurseGeladen && Date.now() - Date.parse(K.stand || 0) > 72e6) kurseLaden(); } });
  setInterval(() => { if (uid && abgelaufen()) abmelden(); }, 30000);
  addEventListener("pagehide", () => { if (offenHaupt || offeneTx.size) schreiben(); });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}
