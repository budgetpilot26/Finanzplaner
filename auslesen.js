/* AUSLESEN: liest Bilder und PDF von Saxo, VIAC, Relai und anderen. Alles geschieht auf diesem Gerät.
   Die Texterkennung wird erst geladen, wenn du sie brauchst. */
import { arbeiter } from "./schutz.js";
import { ANLAGEN, posWert, kursAm, istRest, restSetzen, rund, tag } from "./rechnen.js";

const hier = (d) => new URL(d, import.meta.url).href;
let pdfArbeiter = null;
/* ---------- Datei zu Textzeilen ---------- */
/* Wörter, die auf gleicher Höhe stehen, bilden eine Zeile. So gehören Name links und Betrag rechts zusammen. */
export function zeilenBilden(W) {
  const Z = [];
  W.filter((w) => w.t.trim()).sort((a, b) => a.y - b.y).forEach((w) => { const z = Z.find((q) => Math.abs(q.y - w.y) < Math.min(q.h, w.h) * .55); if (z) { z.W.push(w); z.y = (z.y * (z.W.length - 1) + w.y) / z.W.length; } else Z.push({ y: w.y, h: w.h, W: [w] }); });
  return Z.sort((a, b) => a.y - b.y).map((z) => z.W.sort((a, b) => a.x - b.x).map((w) => w.t.trim()).join(" "));
}
async function vorbereitet(bild) {
  const f = Math.min(2600 / Math.max(bild.width, bild.height * .5), Math.max(1, 1400 / bild.width)), c = document.createElement("canvas"); c.width = Math.round(bild.width * f); c.height = Math.min(8000, Math.round(bild.height * f));
  const x = c.getContext("2d", { willReadFrequently: true }); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(bild, 0, 0, bild.width * f, bild.height * f);
  /* Grau statt Farbe, und helle Schrift auf dunklem Grund umkehren. */
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data; let s = 0;
  for (let i = 0; i < p.length; i += 4) { const g = Math.max(p[i], p[i + 1], p[i + 2]) * .5 + (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11) * .5; p[i] = p[i + 1] = p[i + 2] = g; s += g; }
  if (s / (p.length / 4) < 118) for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = 255 - p[i];
  x.putImageData(d, 0, 0); return c;
}
async function erkennen(leser, c) {
  const r = await leser.recognize(c, {}, { text: false, blocks: true }), W = [];
  (r.data.blocks || []).forEach((b) => b.paragraphs.forEach((a) => a.lines.forEach((l) => l.words.forEach((w) => { if (w.confidence > 25) W.push({ t: w.text, x: w.bbox.x0, y: (w.bbox.y0 + w.bbox.y1) / 2, h: Math.max(12, w.bbox.y1 - w.bbox.y0) }); }))));
  return zeilenBilden(W);
}
export async function textLesen(dateien, melde) {
  let leser = null; const Z = [];
  const ocr = async (bild) => {
    if (!leser) { melde("Texterkennung wird geladen. Beim ersten Mal sind das rund 6 MB."); const t = await import("./tesseract.js"); leser = await (t.default || t).createWorker("deu", 1, { workerPath: arbeiter("tesseract-worker.js"), corePath: hier("tesseract-kern.js"), langPath: hier("./").replace(/\/$/, ""), workerBlobURL: false, cacheMethod: "none", gzip: true }); await leser.setParameters({ tessedit_pageseg_mode: "11", preserve_interword_spaces: "1" }); }
    melde("Text wird erkannt"); return erkennen(leser, await vorbereitet(bild));
  };
  try {
    for (const f of dateien.slice(0, 8)) {
      if (f.size > 2e7) throw new Error("Eine Datei ist grösser als 20 MB.");
      const kopf = new TextDecoder("latin1").decode(await f.slice(0, 1024).arrayBuffer());
      if (kopf.includes("%PDF-")) {
        melde("PDF wird gelesen"); const pdf = await import("./pdf.js"); if (!pdfArbeiter) pdfArbeiter = new Worker(arbeiter("pdf-worker.js", true), { type: "module" }); pdf.GlobalWorkerOptions.workerPort = pdfArbeiter;
        const auftrag = pdf.getDocument({ data: new Uint8Array(await f.arrayBuffer()), disableFontFace: true, isEvalSupported: false, enableXfa: false, verbosity: 0 }); let doc;
        try { doc = await auftrag.promise; } catch (e) { throw new Error(e && e.name === "PasswordException" ? "Das PDF ist mit einem Passwort geschützt. Mache stattdessen ein Bildschirmfoto." : "Das PDF konnte nicht gelesen werden."); }
        try {
          for (let n = 1; n <= Math.min(doc.numPages, 10); n++) {
            const s = await doc.getPage(n), t = (await s.getTextContent()).items.filter((i) => i.str && i.str.trim());
            if (t.length > 5) { Z.push(...zeilenBilden(t.map((i) => ({ t: i.str, x: i.transform[4], y: -i.transform[5], h: Math.max(6, Math.abs(i.transform[3]) || i.height) })))); continue; }
            const v = s.getViewport({ scale: 2.2 }), c = document.createElement("canvas"); c.width = v.width; c.height = v.height; await s.render({ canvas: c, canvasContext: c.getContext("2d"), viewport: v }).promise; Z.push(...await ocr(c));
          }
        } finally { await auftrag.destroy(); }
      } else {
        let b; try { b = await createImageBitmap(f); } catch (e) { throw new Error("Dieses Bildformat kann dein Browser nicht öffnen. Nimm JPG, PNG oder PDF."); }
        Z.push(...await ocr(b)); b.close();
      }
    }
  } finally { if (leser) await leser.terminate(); }
  return Z;
}

/* ---------- Textzeilen zu Werten ---------- */
export function zahlAus(t) {
  t = t.replace(/['’‘`´ʼ\u00a0\u202f\s]/g, "").replace(/[−–]/g, "-"); if (!/^[+-]?\d[\d.,]*$/.test(t)) return NaN; t = t.replace(/[.,]+$/, "");
  if (/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, ""); else if (/^[+-]?\d{1,3}(\.\d{3})+,\d+$/.test(t) || /^[+-]?\d{1,3}(\.\d{3}){2,}$/.test(t)) t = t.replace(/\./g, "").replace(",", "."); else t = t.replace(",", ".");
  return /^[+-]?\d+(\.\d+)?$/.test(t) ? parseFloat(t) : NaN;
}
export function zahlen(z) {
  const L = []; z = z.replace(/\b[A-Z]{2}[A-Z0-9]{9}\d\b/g, " ").replace(/\b\d{1,2}[.\/]\s?\d{1,2}[.\/]\s?(\d{4}|\d{2})\b/g, " ").replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, " ");
  const re = /[+\-−–]?\d[\d'’‘`´ʼ\u00a0\u202f]*(?:[.,]\d+)*(?:['’‘`´ʼ]\d{3})*(?:[.,]\d+)?/g; let m;
  while ((m = re.exec(z))) {
    const v = zahlAus(m[0]), nach = z.slice(re.lastIndex, re.lastIndex + 14), vor = z.slice(Math.max(0, m.index - 14), m.index); if (isNaN(v) || /[A-Za-zÄÖÜäöü&]$/.test(vor)) continue;
    const e = (nach.match(/^\s*(%|btc|eth|sats?|satoshis?|stk|stück|anteile?|chf|fr\.?|usd|eur|\$|€|₿)/i) || [])[1] || (vor.match(/(btc|eth|₿|stk\.?|stück|anteile?|anzahl|menge|chf|fr\.?|usd|eur|\$|€)[:\s]*$/i) || [])[1] || "";
    L.push({ v: Math.abs(v), t: m[0], e: e.toLowerCase().replace(/\.$/, ""), dez: (m[0].match(/[.,](\d+)$/) || ["", ""])[1].length, vz: /^[+\-−–]/.test(m[0]) });
  }
  return L;
}
const FUELL = new Set(["ishares", "etf", "ucits", "index", "fund", "ipf", "chf", "usd", "eur", "acc", "dist", "the", "swap", "inst", "nt", "ch", "ag", "de", "und", "von", "ii", "iii"]);
const worte = (t) => [...new Set(t.toLowerCase().replace(/s\s?&\s?p/g, "sp").replace(/small\s?cap/g, "smallcap").replace(/[^a-z0-9äöüéè]+/g, " ").trim().split(" "))].filter((w) => w.length > 1);
function nah(a, b) { if (a === b) return true; if (a.length < 5 || Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, f = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++f > 1) return false; if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; } } return f + (a.length - i) + (b.length - j) <= 1; }
const betraegtCHF = (x) => !["%", "btc", "eth", "sat", "sats", "satoshi", "satoshis", "₿", "stk", "stück", "anteil", "anteile", "anzahl", "menge"].includes(x.e);
function neben(Z, re, nicht) { for (let i = 0; i < Z.length; i++) { const m = Z[i].match(re); if (!m || (nicht && nicht.test(Z[i]))) continue; const a = zahlen(Z[i].slice(m.index)).filter((x) => betraegtCHF(x) && !x.vz), b = a.length ? a : Z[i + 1] && !/[a-zäöü]{4}/i.test(Z[i + 1]) ? zahlen(Z[i + 1]).filter((x) => betraegtCHF(x) && !x.vz) : []; const g = b.find((x) => x.dez === 2 || x.e === "chf") || b[0]; if (g) return g.v; } return null; }
/* Sucht die Werte zu einem Konto. unsicher = berechnet oder mehrdeutig, wird in der App markiert. */
export function auswerten(Z, a, K) {
  const P = a.pos.filter((p) => !istRest(p)), N = P.map((p) => worte(p.n).filter((w) => !FUELL.has(w))), haeufig = {}; N.forEach((W) => W.forEach((w) => { haeufig[w] = (haeufig[w] || 0) + 1; }));
  const paare = []; Z.forEach((z, i) => { const w1 = worte(z), w2 = w1.concat(worte(Z[i + 1] || "")); P.forEach((p, q) => { const punkte = (W) => { let s = 0, t = 0; N[q].forEach((n) => { const g = 1 / haeufig[n]; t += g; if (W.some((w) => nah(n, w))) s += g; }); return t ? s / t : 0; }; const s1 = punkte(w1), s2 = punkte(w2); if (s1 >= .6) paare.push({ i, q, s: s1 + .01 }); else if (s1 > .2 && s2 >= .75) paare.push({ i, q, s: s2 - .1 }); }); });
  const wo = {}, belegt = new Set(); paare.sort((x, y) => y.s - x.s || x.i - y.i).forEach((x) => { if (wo[x.q] !== undefined || belegt.has(x.i)) return; wo[x.q] = x.i; belegt.add(x.i); });
  const werte = {}, start = Object.values(wo).sort((x, y) => x - y);
  P.forEach((p, q) => {
    if (wo[q] === undefined) return; const i = wo[q], ende = Math.min(start.find((x) => x > i) ?? Z.length, i + 5), L = Z.slice(i, ende).flatMap(zahlen).filter((x) => !(N[q].includes(x.t) && x.e !== "chf")), k = p.k ? kursAm(K, p.k) : null, kr = (ANLAGEN[p.k] || {}).krypto;
    const e = einzel(p, L, k, kr); if (e) werte[p.id] = e;
  });
  /* Krypto: Menge kann irgendwo stehen, auch ohne Namen. */
  P.forEach((p) => { const kr = (ANLAGEN[p.k] || {}).krypto; if (!kr || (werte[p.id] && !werte[p.id].unsicher)) return; const e = einzel(p, Z.flatMap(zahlen).filter((x) => mengeKrypto(x, p.k) !== null), null, true); if (e) werte[p.id] = e; });
  const rest = a.art === "depot" ? neben(Z, /nicht investiert|cash|barbestand|bargeld|barguthaben|verfügbar|liquidität|liquide mittel|kassenbestand/i) : null;
  const eing = neben(Z, /einzahlungen|einbezahlt|eingezahlt|total investiert|investierter betrag|einstandswert/i, /nicht investiert/i), total = neben(Z, /gesamtvermögen|gesamtwert|portfoliowert|portfolio-wert|depotwert|kontowert|gesamtguthaben|vermögenswert|aktueller wert|\btotal\b|\bvermögen\b/i, /einzahl|gewinn|rendite|investiert/i);
  /* Nur der Gesamtwert ist sichtbar: auf die Fonds verteilen. */
  if (total && a.art === "s3a" && !Object.keys(werte).length) { const s = P.reduce((q, p) => q + posWert(p, K), 0); if (s > 0) P.forEach((p) => { if (p.stk === null) werte[p.id] = { v: rund(posWert(p, K) * total / s), unsicher: 1 }; }); }
  const text = Z.join(" ").toLowerCase(), punkte = Object.values(werte).filter((x) => !x.unsicher).length * 2 + Object.keys(werte).length + worte(a.n).filter((w) => w.length > 3 && !["säule", "konto", "depot", "bitcoin"].includes(w) && text.includes(w)).length * 4;
  return { werte, rest, eing, total, punkte };
}
function mengeKrypto(x, k) { const m = { btc: ["btc", "₿"], eth: ["eth"] }[k] || []; if (m.includes(x.e)) return x.v; if (k === "btc" && /^sat/.test(x.e)) return x.v / 1e8; if (!x.e && x.dez >= 5) return x.v; return null; }
function einzel(p, L, k, kr) {
  if (kr) { const m = L.map((x) => ({ x, m: mengeKrypto(x, p.k) })).filter((q) => q.m > 0); if (m.length) return { v: +m[0].m.toFixed(8), unsicher: m[0].x.e ? 0 : 1 }; const c = L.filter((x) => betraegtCHF(x) && !x.vz && x.dez === 2 && !(k && Math.abs(x.v / k - 1) < .15)); return k && c.length && p.stk !== null ? { v: +(c[0].v / k).toFixed(6), unsicher: 1 } : null; }
  if (p.stk !== null) {
    const G = L.filter((x) => Number.isInteger(x.v) && x.v > 0 && x.e !== "%" && !x.vz), st = G.find((x) => ["stk", "stück", "anteil", "anteile", "anzahl", "menge"].includes(x.e)); let best = null;
    if (k) G.forEach((g) => L.forEach((w) => { if (w === g || w.vz || !betraegtCHF(w)) return; const f = Math.abs(g.v * k / w.v - 1); if (f < .04 && (!best || f < best.f)) best = { f, v: g.v }; }));
    if (best) return { v: best.v, unsicher: 0 }; if (st) return { v: st.v, unsicher: 0 };
    const w = L.filter((x) => betraegtCHF(x) && !x.vz && x.dez === 2 && k && x.v > k * .97).sort((x, y) => y.v - x.v)[0]; if (w) { const n = Math.round(w.v / k); if (n > 0 && Math.abs(w.v / k / n - 1) < .04) return { v: n, unsicher: 1 }; } return null;
  }
  const c = L.filter((x) => betraegtCHF(x) && !x.vz && (x.dez === 2 || x.e === "chf" || x.v >= 100)); if (!c.length) return null; const g = Math.max(...c.map((x) => x.v)); return { v: g, unsicher: c.length > 1 ? 1 : 0 };
}
/* Bestätigte Werte ins Konto schreiben. Mehr Anteile gelten als Kauf zum heutigen Kurs. */
export function eintragen(a, K, X) {
  const P = a.pos.filter((p) => !istRest(p)), alt = P.reduce((s, p) => s + (p.einst || 0), 0), d = tag(); let gekauft = 0;
  P.forEach((p) => {
    const v = X.werte[p.id]; if (v === undefined || v === null || !(v >= 0)) return; const k = p.k ? kursAm(K, p.k) : 0;
    if (p.stk !== null) { const n = +(v - p.stk).toFixed(8); if (!n) return; gekauft += n * (k || p.ek || 0); if (p.einst !== null) p.einst = rund(n > 0 ? p.einst + n * (k || p.ek || 0) : p.stk > 0 ? p.einst * v / p.stk : 0); if (!p.stk) { p.seit = d; p.kf = []; if (p.einst === null) p.einst = rund(n * (k || 0)); } else p.kf = (p.kf || []).concat({ d, s: n }); p.stk = v; }
    else if (Math.abs(v - posWert(p, K)) >= .01) { p.w = v; p.d = d; }
  });
  if (X.rest !== null && X.rest !== undefined) restSetzen(a, X.rest);
  /* Neue Anteile wurden aus dem nicht investierten Geld bezahlt. */
  else if (gekauft > 0) { const r = a.pos.find(istRest); if (r) restSetzen(a, r.w - gekauft); }
  if (X.eing > 0) { const W = P.map((p) => posWert(p, K)), s = W.reduce((q, w) => q + w, 0), mehr = X.eing - alt; if (s > 0) P.forEach((p, i) => { p.einst = rund(X.eing * W[i] / s); if (alt > 0 && mehr > 1 && p.stk === null) { const k = p.k ? kursAm(K, p.k) : 0; p.kf = (p.kf || []).concat({ d, s: mehr * W[i] / s / (k || 1) }); } }); }
}
