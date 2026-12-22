/* KURSAUTOMAT: läuft einmal täglich bei GitHub und schreibt kurse.json.
   Braucht kein Passwort und kennt weder Beträge noch Stückzahlen. */
import { readFile, writeFile } from "node:fs/promises";

// sym: mögliche Kürzel, das erste passende gewinnt. nah: ungefährer Kurs als Schutz gegen verwechselte Titel.
const LISTE = {
  acwi:   { sym: ["SSAC.SW"], cur: "CHF", nah: 98.6 },
  sp500:  { sym: ["SP5C.SW"], cur: "USD", nah: 5.27 },
  sc600:  { sym: ["USASUS.SW"], cur: "CHF", nah: 71.6, misch: "USD" },
  spi:    { sym: ["CHSPI.SW"], cur: "CHF", nah: 180.4 },
  vt:     { sym: ["VT"], cur: "USD" },
  vwrl:   { sym: ["VWRL.SW"] },
  nasdaq: { sym: ["CNDX.SW", "CNDX.L"] },
  smim:   { sym: ["CSSMIM.SW"], cur: "CHF" },
  gold:   { sym: ["ZGLD.SW"], cur: "CHF" },
  eth:    { sym: ["ETH-CHF", "ETH-USD"], krypto: true, ersatz: "ethereum" },
  usa:    { sym: ["CSUS.SW"] },
  welt:   { sym: ["SWDA.SW", "IWDA.L"] },
  weltsc: { sym: ["WSML.SW", "WSML.L", "IUSN.DE"] },
  em:     { sym: ["EIMI.SW", "EIMI.L"] },
  smi:    { sym: ["CSSMI.SW"] },
  btc:    { sym: ["BTC-CHF"], krypto: true, ersatz: "bitcoin" }
};
const DATEI = "kurse.json", SYM = /^[A-Z0-9.=^-]{1,15}$/, warten = (ms) => new Promise((r) => setTimeout(r, ms));

async function holen(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (X11; Linux x86_64)", accept: "application/json" }, signal: AbortSignal.timeout(20000) });
      if (r.ok) return await r.json();
      if (r.status === 404) return null;
    } catch (e) { /* gleich nochmals */ }
    await warten(2500 * (i + 1));
  }
  return null;
}
/* Tageskurse eines Titels: { cur, h: { "2026-12-22": 98.62 } } */
async function reihe(sym) {
  if (!SYM.test(sym)) return null;
  const r = await holen("https://query" + (Math.random() < .5 ? 1 : 2) + ".finance.yahoo.com/v8/finance/chart/" + encodeURIComponent(sym) + "?range=2y&interval=1d");
  const x = r && r.chart && r.chart.result && r.chart.result[0];
  if (!x || !x.meta || x.meta.symbol !== sym || !Array.isArray(x.timestamp)) return null;
  const c = x.indicators && x.indicators.quote && x.indicators.quote[0] && x.indicators.quote[0].close, h = {};
  if (!Array.isArray(c)) return null;
  x.timestamp.forEach((t, i) => { if (typeof c[i] === "number" && isFinite(c[i]) && c[i] > 0) h[new Date((t + (x.meta.gmtoffset || 0)) * 1000).toISOString().slice(0, 10)] = c[i]; });
  let cur = String(x.meta.currency || "");
  if (cur === "GBp") { cur = "GBP"; Object.keys(h).forEach((k) => { h[k] /= 100; }); }
  return Object.keys(h).length ? { cur, h } : null;
}
async function kryptoErsatz(name) {
  const r = await holen("https://api.coingecko.com/api/v3/coins/" + name + "/market_chart?vs_currency=chf&days=365&interval=daily"), h = {};
  if (!r || !Array.isArray(r.prices)) return null;
  r.prices.forEach(([t, p]) => { if (p > 0) h[new Date(t).toISOString().slice(0, 10)] = p; });
  return Object.keys(h).length ? { cur: "CHF", h } : null;
}
const wechsel = {};
async function inFranken(x) {
  if (x.cur === "CHF") return x.h;
  if (!/^[A-Z]{3}$/.test(x.cur)) return null;
  if (!(x.cur in wechsel)) wechsel[x.cur] = await reihe(x.cur + "CHF=X");
  const w = wechsel[x.cur]; if (!w) return null;
  const T = Object.keys(w.h).sort(), o = {}; let i = 0, k = w.h[T[0]];
  for (const t of Object.keys(x.h).sort()) { while (i < T.length && T[i] <= t) k = w.h[T[i++]]; o[t] = x.h[t] * k; }
  return o;
}
/* Manche Reihen enthalten Dollar-Kurse, die als Franken angeschrieben sind. Vom neusten Kurs rückwärts gilt
   an jedem Tag die Lesart (Franken oder Dollar), die besser zum Folgetag passt. */
async function entmischen(h, von, start) {
  if (!(von in wechsel)) wechsel[von] = await reihe(von + "CHF=X");
  const w = wechsel[von]; if (!w) return null;
  const W = Object.keys(w.h).sort(), o = {}; let ref = start, i = W.length - 1;
  for (const t of Object.keys(h).sort().reverse()) {
    while (i > 0 && W[i] > t) i--;
    const a = h[t], b = a * w.h[W[i]];
    ref = o[t] = Math.abs(a / ref - 1) <= Math.abs(b / ref - 1) ? a : b;
  }
  return o;
}
/* Aktiensplits zurückrechnen und einzelne Fehlkurse weglassen, ebenfalls vom neusten Kurs rückwärts. */
function putzen(h, krypto) {
  const T = Object.keys(h).sort().reverse(), o = {}, grenze = krypto ? .45 : .22, nahe = (x, y) => Math.abs(x / y - 1) < grenze;
  let ref = h[T[0]], faktor = 1; const splits = [];
  T.forEach((t, i) => {
    const x = h[t] * faktor;
    if (nahe(x, ref)) { ref = o[t] = x; return; }
    const v = x / ref, q0 = v > 1 ? v : 1 / v, n = [2, 3, 4, 5, 8, 10, 20, 25, 50, 100, 200, 500, 1000].reduce((a, b) => (Math.abs(Math.log(b / q0)) < Math.abs(Math.log(a / q0)) ? b : a)), f = v > 1 ? 1 / n : n;
    const folge = T.slice(i, i + 5);
    // Ein Split ist es nur, wenn auch die Tage davor auf dem neuen Niveau liegen.
    if (!krypto && folge.length === 5 && folge.every((q) => nahe(h[q] * faktor * f, ref))) { faktor *= f; splits.push(t + " 1:" + n); ref = o[t] = h[t] * faktor; }
  });
  return { h: o, splits, weg: T.length - Object.keys(o).length };
}
/* Letzter Wert darf nicht unrealistisch springen. Sonst bleibt der alte Kurs stehen. */
function glaubhaft(h, alt, krypto) {
  const T = Object.keys(h).sort(), neu = h[T[T.length - 1]], vor = alt && alt.c.length ? alt.c[alt.c.length - 1] : T.length > 1 ? h[T[T.length - 2]] : neu;
  return Math.abs(neu / vor - 1) < (krypto ? .6 : .35);
}

let alt = { inst: {} };
try { alt = JSON.parse(await readFile(DATEI, "utf8")); } catch (e) { console.log("Noch keine kurse.json, lege sie neu an."); }
const neu = { v: 1, stand: new Date().toISOString(), inst: {} }, fehler = [];
for (const [k, d] of Object.entries(LISTE)) {
  const vor = alt.inst && alt.inst[k] && Array.isArray(alt.inst[k].t) && Array.isArray(alt.inst[k].c) ? alt.inst[k] : null;
  let gut = null, sym = "";
  // Ein einmal gewähltes Kürzel bleibt, sonst entstünde ein falscher Kurssprung.
  for (const s of vor && d.sym.includes(vor.sym) ? [vor.sym] : d.sym) {
    const x = await reihe(s); await warten(400);
    if (!x || (d.cur && x.cur !== d.cur)) continue;
    const T = Object.keys(x.h).sort(), letzter = x.h[T[T.length - 1]];
    if (d.nah && !vor && Math.abs(letzter / d.nah - 1) > .45) continue;
    if (d.misch) { x.h = await entmischen(x.h, d.misch, vor ? vor.c[vor.c.length - 1] : d.nah); if (!x.h) continue; }
    const sauber = putzen(x.h, d.krypto); x.h = sauber.h;
    if (sauber.splits.length || sauber.weg) console.log("  " + s + " bereinigt:", sauber.splits.join(", ") || "kein Split", "/", sauber.weg, "Fehlkurse entfernt");
    const h = await inFranken(x);
    if (h && glaubhaft(h, vor, d.krypto)) { gut = h; sym = s; break; }
  }
  if (!gut && d.ersatz) { const h = await kryptoErsatz(d.ersatz); if (h && glaubhaft(h.h, vor, true)) { gut = h.h; sym = vor ? vor.sym : d.sym[0]; } }
  if (!gut) { fehler.push(k); if (vor) neu.inst[k] = vor; continue; }
  const alle = {}; const ab = Object.keys(gut).sort()[0];
  // Alte Werte nur für die Zeit vor der neuen Reihe behalten, sonst blieben früher gespeicherte Fehler stehen.
  if (vor) vor.t.forEach((t, i) => { if (t < ab) alle[t] = vor.c[i]; });
  Object.assign(alle, gut); const rein = putzen(alle, d.krypto).h; Object.keys(alle).forEach((t) => { if (rein[t]) alle[t] = rein[t]; else delete alle[t]; });
  const T = Object.keys(alle).sort().slice(-1100);
  neu.inst[k] = { sym, t: T, c: T.map((t) => +alle[t].toPrecision(7)) };
  console.log(k.padEnd(7), sym.padEnd(10), T[T.length - 1], neu.inst[k].c[T.length - 1], "CHF");
}
if (fehler.length) console.log("::warning::Kein neuer Kurs für: " + fehler.join(", "));
if (fehler.length === Object.keys(LISTE).length) { console.log("::error::Kursquelle nicht erreichbar. Die alten Kurse bleiben stehen."); process.exit(1); }
await writeFile(DATEI, JSON.stringify(neu));
