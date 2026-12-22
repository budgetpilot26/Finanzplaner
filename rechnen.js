/* RECHNEN: alle Berechnungen, ohne Bildschirm. Hier steht, wie Vermögen, Budget und Prognose entstehen. */

export const p2 = (n) => String(n).padStart(2, "0");
export const tag = (d = new Date()) => d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
export const monat = (d = new Date()) => tag(d).slice(0, 7);
export const mPlus = (m, n) => { const i = +m.slice(0, 4) * 12 + (+m.slice(5) - 1) + n; return Math.floor(i / 12) + "-" + p2((i % 12) + 1); };
export const rund = (n) => Math.round(n * 100) / 100;
const zahl = (x, d = 0) => (typeof x === "number" && isFinite(x) ? x : d);

/* ---------- Anlagen, die der Kursautomat kennt ----------
   l = geschätzte Länderaufteilung in Prozent. ref = Fonds hat keinen Börsenkurs, darum folgt er einem ETF mit gleichem Index. */
export const ANLAGEN = {
  acwi:    { n: "iShares MSCI All Country World (CHF)", l: { us: 64, ch: 2, em: 10, re: 24 } },
  sp500:   { n: "Amundi Core S&P 500 Swap (USD)", l: { us: 100 } },
  sc600:   { n: "Amundi S&P SmallCap 600 Screened (CHF)", l: { us: 100 } },
  spi:     { n: "iShares Core SPI (CH)", l: { ch: 100 } },
  usa:     { n: "Index MSCI USA", ref: 1, l: { us: 100 } },
  welt:    { n: "Index MSCI World", ref: 1, l: { us: 73, re: 27 } },
  weltsc:  { n: "Index MSCI World Small Cap", ref: 1, l: { us: 61, re: 39 } },
  em:      { n: "Index Schwellenländer", ref: 1, l: { em: 100 } },
  smi:     { n: "Index SMI", ref: 1, l: { ch: 100 } },
  btc:     { n: "Bitcoin", krypto: 1, l: {} }
};
export const LAENDER = { us: "USA", ch: "Schweiz", em: "Schwellenländer", re: "Übrige Länder" };
/* zaehlt = gehört zum Vermögen. anlage = Wert folgt den Kursen. */
export const ARTEN = {
  bar:      { n: "Konto", zaehlt: 1 },
  depot:    { n: "Depot", zaehlt: 1, anlage: 1 },
  s3a:      { n: "Säule 3a", zaehlt: 1, anlage: 1 },
  btc:      { n: "Bitcoin", zaehlt: 1, anlage: 1 },
  gebunden: { n: "Gebundenes Geld", zaehlt: 1 },
  steuer:   { n: "Steuerreserve", zaehlt: 0 }
};

/* ---------- Kurse prüfen (die Datei kommt von aussen, darum nichts ungeprüft übernehmen) ---------- */
export function kursePruefen(roh) {
  const o = { stand: "", inst: {} };
  if (!roh || typeof roh !== "object" || !roh.inst || typeof roh.inst !== "object") return o;
  if (typeof roh.stand === "string" && /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(roh.stand)) o.stand = roh.stand;
  for (const k of Object.keys(ANLAGEN)) {
    const x = Object.prototype.hasOwnProperty.call(roh.inst, k) ? roh.inst[k] : null;
    if (!x || !Array.isArray(x.t) || !Array.isArray(x.c) || x.t.length !== x.c.length) continue;
    const t = [], c = [];
    for (let i = Math.max(0, x.t.length - 1500); i < x.t.length; i++) {
      if (typeof x.t[i] !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(x.t[i]) || !(zahl(x.c[i]) > 0) || x.c[i] > 1e8) continue;
      if (t.length && x.t[i] <= t[t.length - 1]) continue;
      t.push(x.t[i]); c.push(x.c[i]);
    }
    if (t.length) o.inst[k] = { t, c };
  }
  return o;
}
/* Letzter Kurs an oder vor einem Datum; liegt das Datum vor dem ersten Kurs, gilt der erste. */
export function kursAm(K, k, d) {
  const x = K.inst[k]; if (!x) return null;
  let a = 0, b = x.t.length - 1;
  if (!d || d >= x.t[b]) return x.c[b];
  if (d <= x.t[0]) return x.c[0];
  while (a < b) { const m = (a + b + 1) >> 1; if (x.t[m] <= d) a = m; else b = m - 1; }
  return x.c[a];
}

/* ---------- Vermögen ---------- */
/* Position mit Stückzahl: Stück × Kurs. Position mit Betrag: Betrag folgt dem Kurs seit dem Tag der Eingabe. */
export function posWert(p, K, d) {
  const kurs = p.k ? kursAm(K, p.k, d) : null;
  if (p.stk !== null && p.stk !== undefined) {
    if (kurs) return p.stk * kurs;
    return p.stk * zahl(p.ek);
  }
  if (kurs) { const anker = kursAm(K, p.k, p.d); if (anker) return zahl(p.w) * kurs / anker; }
  return zahl(p.w);
}
export const kontoWert = (a, K, d) => ARTEN[a.art].anlage ? (a.pos || []).reduce((s, p) => s + posWert(p, K, d), 0) : zahl(a.b);
export function vermoegen(S, K) {
  const z = S.konten.map((a) => ({ a, w: kontoWert(a, K) }));
  return { zeilen: z, total: z.reduce((s, x) => s + (ARTEN[x.a.art].zaehlt ? x.w : 0), 0) };
}
/* Wie sich die heutigen Bestände über einen Zeitraum entwickelt haben. */
export function kursVerlauf(posn, K, abTag) {
  const mit = posn.filter((p) => p.k && K.inst[p.k] && posWert(p, K) > 0);
  if (!mit.length) return [];
  const tage = new Set();
  mit.forEach((p) => K.inst[p.k].t.forEach((t) => { if (t >= abTag) tage.add(t); }));
  const start = mit.reduce((m, p) => (K.inst[p.k].t[0] > m ? K.inst[p.k].t[0] : m), abTag);
  /* Nur Handelstage: Bitcoin allein erzeugt sonst flache Wochenenden. */
  const nurBtc = mit.every((p) => p.k === "btc");
  return [...tage].sort().filter((t) => t >= start && (nurBtc || ![0, 6].includes(new Date(t + "T12:00:00Z").getUTCDay())))
    .map((t) => ({ t, w: mit.reduce((s, p) => s + posWert(p, K, t), 0) }));
}
export function laender(S, K) {
  const o = { us: 0, ch: 0, em: 0, re: 0 }; let t = 0;
  S.konten.forEach((a) => { if (a.art !== "depot" && a.art !== "s3a") return;
    (a.pos || []).forEach((p) => { const w = posWert(p, K), l = (ANLAGEN[p.k] || {}).l; if (!l || !(w > 0)) return; t += w; Object.keys(o).forEach((q) => { o[q] += w * (l[q] || 0) / 100; }); }); });
  return { t, o };
}
export function btcAnteil(S, K) {
  const v = vermoegen(S, K), b = v.zeilen.filter((x) => x.a.art === "btc").reduce((s, x) => s + x.w, 0);
  return v.total > 0 ? b / v.total * 100 : 0;
}
/* Nächster Kauf: nur ganze Anteile, immer dort, wo am meisten zum Ziel fehlt. */
export function kaufplan(a, K, betrag) {
  const P = (a.pos || []).filter((p) => p.soll > 0).map((p) => ({ p, kurs: p.k ? kursAm(K, p.k) : null, w: posWert(p, K), n: 0 }));
  if (!P.length || P.some((x) => !(x.kurs > 0))) return null;
  const summe = P.reduce((s, x) => s + x.p.soll, 0), ziel = P.reduce((s, x) => s + x.w, 0) + betrag;
  let rest = betrag;
  for (let i = 0; i < 5000; i++) {
    let best = null, fehlt = 0;
    P.forEach((x) => { const f = ziel * x.p.soll / summe - x.w - x.n * x.kurs; if (x.kurs <= rest && f > x.kurs / 2 && f > fehlt) { best = x; fehlt = f; } });
    if (!best) break;
    best.n++; rest -= best.kurs;
  }
  return { P, rest: rund(rest) };
}

/* ---------- Budget und Ausgaben ---------- */
/* Betrag, der in einem Monat gilt: letzter Schritt mit «ab» vor oder in diesem Monat. */
export function stufe(L, m) { let b = 0, t = ""; (L || []).forEach((s) => { if (s.ab <= m && s.ab >= t) { b = zahl(s.b); t = s.ab; } }); return b; }
export function stufeSetzen(L, m, b) { return (L || []).filter((s) => s.ab !== m).concat({ ab: m, b }).sort((x, y) => x.ab.localeCompare(y.ab)); }
export const subsVon = (S) => { const o = {}; S.budgets.forEach((b) => b.subs.forEach((s) => { o[s.id] = b; })); return o; };
export function monatsbild(S, tx, m) {
  const sub = {}, zu = subsVon(S); let ein = 0, unklar = 0, umb = 0;
  tx.forEach((x) => {
    if (x.c === "lohn" || x.c === "ein") ein += x.b;
    else if (x.c === "umb") umb++;
    else if (zu[x.c]) sub[x.c] = (sub[x.c] || 0) - x.b;
    else unklar -= x.b;
  });
  const B = S.budgets.map((b) => {
    const voll = stufe(b.soll, m), nb = Math.min(zahl(b.nb), voll);
    return { b, voll, soll: rund(voll - nb), nb, ist: rund(b.subs.reduce((s, q) => s + (sub[q.id] || 0), 0)) };
  });
  const z = B.filter((x) => !x.b.reserve);
  return { B, sub, unklar: rund(unklar), umb, ein: rund(ein), lohn: stufe(S.lohn, m),
    ist: rund(z.reduce((s, x) => s + x.ist, 0) + unklar), soll: rund(z.reduce((s, x) => s + x.soll, 0)) };
}

/* ---------- Prognose ---------- */
/* Monat für Monat: Rendite, Sparplan, geplante Umbuchungen und einmalige Kosten. */
export function prognose(S, K, o) {
  const jetzt = o.ab || monat(), n = o.jahre * 12, r = o.r / 100, inf = (o.teuerung || 0) / 100;
  const A = S.konten.map((a) => ({ a, w: Math.max(kontoWert(a, K), 0) })), nach = {};
  A.forEach((x) => { nach[x.a.id] = x; });
  const erstes = A.find((x) => x.a.art === "depot") || A.find((x) => x.a.art === "bar");
  const monate = [jetzt], reihen = A.map((x) => [x.w]); let ein = A.reduce((s, x) => s + (ARTEN[x.a.art].zaehlt ? x.w : 0), 0); const eigen = [ein];
  for (let i = 1; i <= n; i++) {
    const m = mPlus(jetzt, i);
    A.forEach((x) => {
      const j = x.a.art === "depot" || x.a.art === "s3a" ? r : x.a.art === "bar" || x.a.art === "steuer" ? zahl(x.a.zins) / 100 : 0;
      x.w *= Math.pow(1 + j, 1 / 12);
      const f = stufe(x.a.plan, m); x.w += f; if (ARTEN[x.a.art].zaehlt) ein += f;
    });
    if (o.extra && erstes) { erstes.w += o.extra; ein += o.extra; }
    (S.einmal || []).forEach((e) => {
      if (e.m !== m) return;
      const v = nach[e.von], z = nach[e.nach];
      let b = zahl(e.b); if (v) { if (z) b = Math.min(b, Math.max(v.w, 0)); v.w -= b; } if (z) z.w += b;
      const zv = v && ARTEN[v.a.art].zaehlt, zz = z && ARTEN[z.a.art].zaehlt;
      if (zv && !zz) ein -= b; if (zz && !zv) ein += b;
    });
    A.forEach((x) => { if (x.w < 0 && erstes !== x && x.a.art !== "bar") x.w = 0; });
    const real = Math.pow(1 + inf, i / 12);
    monate.push(m); A.forEach((x, q) => reihen[q].push(x.w / real)); eigen.push(ein / real);
  }
  const total = monate.map((_, i) => A.reduce((s, x, q) => s + (ARTEN[x.a.art].zaehlt ? reihen[q][i] : 0), 0));
  return { monate, konten: S.konten, reihen, total, eigen };
}
/* Wann ist ein Ziel erreicht? Gerechnet ohne Rendite, damit es nicht zu optimistisch ist. */
export function zielMonat(S, K, z) {
  const i = S.konten.findIndex((a) => a.id === z.konto); if (i < 0) return null;
  const w = kontoWert(S.konten[i], K); if (w >= z.b) return { w, m: monat(), da: 1 };
  const P = prognose(S, K, { r: 0, jahre: 15 }), R1 = P.reihen[i];
  /* Erst zählen, wenn der Betrag danach nicht mehr unter das Ziel fällt (z. B. wegen des Umzugs). */
  let j = R1.length; while (j > 0 && R1[j - 1] >= z.b - .005) j--;
  return { w, m: j >= R1.length ? null : P.monate[j] };
}
/* Was als Nächstes ansteht: Änderungen am Sparplan und einmalige Vorgänge. */
export function naechstes(S, K, anz) {
  const L = [], jetzt = monat(), kn = (id) => (S.konten.find((a) => a.id === id) || {}).n;
  for (let i = 1; i <= 15; i++) {
    const m = mPlus(jetzt, i), vor = mPlus(m, -1);
    (S.einmal || []).forEach((e) => { if (e.m === m) L.push({ m, n: e.n || ((kn(e.von) || "") + " an " + (kn(e.nach) || "")), b: e.b }); });
    const l0 = stufe(S.lohn, vor), l1 = stufe(S.lohn, m); if (l1 !== l0) L.push({ m, n: l0 ? "Neuer Lohn" : "Erster Lohn", b: l1 });
    S.konten.forEach((a) => { const a0 = stufe(a.plan, vor), a1 = stufe(a.plan, m); if (a0 !== a1) L.push({ m, n: a.n + (a1 ? ": Sparrate neu" : ": Sparrate endet"), b: a1 }); });
  }
  return L.slice(0, anz);
}
/* Säule 3a: eingeplante Einzahlung im Jahr gegen das Maximum. */
export function plan3a(S, jahr) {
  let s = zahl(S.max3a && S.max3a.neben);
  S.konten.filter((a) => a.art === "s3a").forEach((a) => { for (let i = 1; i <= 12; i++) s += stufe(a.plan, jahr + "-" + p2(i)); });
  return { s: rund(s), max: zahl(S.max3a && S.max3a.max) };
}

/* ---------- Gespeicherte Daten prüfen (auch bei Import aus einer Datei) ---------- */
const txt = (x, n = 80) => String(typeof x === "string" || typeof x === "number" ? x : "").replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, " ").trim().slice(0, n);
const idr = (x) => (typeof x === "string" && /^[a-z0-9_-]{1,40}$/i.test(x) && !["__proto__", "constructor", "prototype"].includes(x) ? x : "");
const mon = (x) => (typeof x === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(x) ? x : "");
const dat = (x) => (typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : "");
const num = (x, min = -1e9, max = 1e9) => Math.min(max, Math.max(min, zahl(typeof x === "string" ? parseFloat(x) : x)));
const liste = (x, n) => (Array.isArray(x) ? x.slice(0, n) : []);
const stufen = (x) => liste(x, 60).map((s) => ({ ab: mon(s && s.ab), b: num(s && s.b) })).filter((s) => s.ab);
export function pruefen(R) {
  R = R && typeof R === "object" ? R : {};
  const S = { v: 1 };
  S.konten = liste(R.konten, 40).map((a) => {
    a = a || {}; const art = Object.prototype.hasOwnProperty.call(ARTEN, a.art) ? a.art : "bar";
    const o = { id: idr(a.id), n: txt(a.n, 50) || "Konto", art, plan: stufen(a.plan) };
    if (ARTEN[art].anlage) {
      o.pos = liste(a.pos, 60).map((p) => { p = p || {};
        const q = { id: idr(p.id), n: txt(p.n, 90) || "Position", k: Object.prototype.hasOwnProperty.call(ANLAGEN, p.k) ? p.k : "", stk: p.stk === null || p.stk === undefined ? null : num(p.stk, 0), w: num(p.w, 0), d: dat(p.d) || tag(), soll: num(p.soll, 0, 100), ek: num(p.ek, 0) };
        q.einst = p.einst === null || p.einst === undefined ? null : num(p.einst, 0); return q; }).filter((p) => p.id);
    } else { o.b = num(a.b); o.zins = num(a.zins, 0, 20); o.d = dat(a.d) || tag(); }
    return o; }).filter((a) => a.id);
  S.budgets = liste(R.budgets, 40).map((b) => { b = b || {}; return { id: idr(b.id), n: txt(b.n, 50) || "Budget", soll: stufen(b.soll), nb: num(b.nb, 0), reserve: b.reserve ? 1 : 0, subs: liste(b.subs, 20).map((s) => ({ id: idr(s && s.id), n: txt(s && s.n, 50) || "Kategorie" })).filter((s) => s.id) }; }).filter((b) => b.id && b.subs.length);
  S.lohn = stufen(R.lohn);
  S.einmal = liste(R.einmal, 60).map((e) => { e = e || {}; return { id: idr(e.id) || "e" + Math.random().toString(36).slice(2, 9), m: mon(e.m), n: txt(e.n, 60), b: num(e.b, 0), von: idr(e.von), nach: idr(e.nach) }; }).filter((e) => e.m && (e.von || e.nach));
  S.ziele = liste(R.ziele, 20).map((z) => { z = z || {}; return { id: idr(z.id) || "z" + Math.random().toString(36).slice(2, 9), n: txt(z.n, 50) || "Ziel", konto: idr(z.konto), b: num(z.b, 0) }; });
  S.max3a = { max: num(R.max3a && R.max3a.max, 0), neben: num(R.max3a && R.max3a.neben, 0) };
  S.annahmen = { r: num(R.annahmen && R.annahmen.r, 0, 15) || 5, jahre: num(R.annahmen && R.annahmen.jahre, 1, 45) || 10, teuerung: num(R.annahmen && R.annahmen.teuerung, 0, 10) };
  S.regeln = {}; if (R.regeln && typeof R.regeln === "object") Object.keys(R.regeln).slice(0, 1500).forEach((k) => { const c = idr(R.regeln[k]); if (c && k.length <= 60 && k !== "__proto__") S.regeln[k] = c; });
  S.verlauf = {}; if (R.verlauf && typeof R.verlauf === "object") Object.keys(R.verlauf).sort().slice(-900).forEach((k) => { if (dat(k)) S.verlauf[k] = num(R.verlauf[k]); });
  return S;
}
export const txPruefen = (L) => liste(L, 3000).map((x) => { x = x || {}; return { i: idr(x.i), d: dat(x.d), b: num(x.b), t: txt(x.t, 90), c: idr(x.c) || "unk", m: x.m ? 1 : 0 }; }).filter((x) => x.i && x.d && x.b);
