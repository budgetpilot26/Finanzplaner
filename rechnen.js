/* RECHNEN: alle Berechnungen, ohne Bildschirm. Hier steht, wie Vermögen, Budget und Prognose entstehen. */

export const p2 = (n) => String(n).padStart(2, "0");
export const tag = (d = new Date()) => d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
export const monat = (d = new Date()) => tag(d).slice(0, 7);
export const mPlus = (m, n) => { const i = +m.slice(0, 4) * 12 + (+m.slice(5) - 1) + n; return Math.floor(i / 12) + "-" + p2((i % 12) + 1); };
export const rund = (n) => Math.round(n * 100) / 100;
const zahl = (x, d = 0) => (typeof x === "number" && isFinite(x) ? x : d);

/* ---------- Anlagen, die der Kursautomat kennt ----------
   l = geschätzte Länderaufteilung in Prozent, g = Gruppe im Kreisdiagramm, z = kurzer Name im Kursband.
   ref = Fonds hat keinen Börsenkurs, darum folgt er einem ETF mit gleichem Index. */
export const ANLAGEN = {
  acwi:    { n: "iShares MSCI All Country World (CHF)", z: "MSCI ACWI", g: "welt", l: { us: 64, ch: 2, em: 10, re: 24 } },
  sp500:   { n: "Amundi S&P 500 Swap (USD)", z: "S&P 500", g: "usa", l: { us: 100 } },
  sc600:   { n: "Amundi S&P SmallCap 600 Screened (CHF)", z: "SmallCap 600", g: "small", l: { us: 100 } },
  spi:     { n: "iShares Core SPI (CH)", z: "SPI", g: "ch", l: { ch: 100 } },
  vt:      { n: "Vanguard Total World Stock (VT, USD)", z: "VT", g: "welt", l: { us: 62, ch: 2, em: 11, re: 25 } },
  vwrl:    { n: "Vanguard FTSE All-World (VWRL, CHF)", z: "FTSE All-World", g: "welt", l: { us: 63, ch: 2, em: 10, re: 25 } },
  nasdaq:  { n: "iShares Nasdaq 100 (USD)", z: "Nasdaq 100", g: "usa", l: { us: 97, re: 3 } },
  smim:    { n: "iShares SMIM (CH)", z: "SMIM", g: "ch", l: { ch: 100 } },
  gold:    { n: "ZKB Gold ETF (CHF)", z: "Gold", g: "gold", l: {} },
  btc:     { n: "Bitcoin", z: "Bitcoin", g: "krypto", krypto: 1, l: {} },
  eth:     { n: "Ethereum", z: "Ethereum", g: "krypto", krypto: 1, l: {} },
  usa:     { n: "Index MSCI USA", z: "MSCI USA", ref: 1, g: "usa", l: { us: 100 } },
  welt:    { n: "Index MSCI World", z: "MSCI World", ref: 1, g: "welt", l: { us: 73, re: 27 } },
  weltsc:  { n: "Index MSCI World Small Cap", z: "World Small Cap", ref: 1, g: "small", l: { us: 61, re: 39 } },
  em:      { n: "Index Schwellenländer", z: "Emerging Markets", ref: 1, g: "em", l: { em: 100 } },
  smi:     { n: "Index SMI", z: "SMI", ref: 1, g: "ch", l: { ch: 100 } }
};
export const GRUPPEN = { welt: ["Aktien weltweit", 0], usa: ["Aktien USA", 1], small: ["Aktien kleine Firmen", 2], ch: ["Aktien Schweiz", 4], em: ["Aktien Schwellenländer", 5], krypto: ["Krypto", 3], gold: ["Gold", 6], sonst: ["Andere Anlagen", 7], cash: ["Nicht investiert", 8] };
export const LAENDER = { us: ["USA", 1], ch: ["Schweiz", 4], em: ["Schwellenländer", 5], re: ["Übrige Länder", 0], ohne: ["Ohne Land (Krypto, Gold, Bargeld)", 8] };
/* zaehlt = gehört zum Vermögen. anlage = Wert folgt den Kursen. */
export const ARTEN = {
  bar:      { n: "Konto", zaehlt: 1 },
  depot:    { n: "Depot oder andere Anlage", zaehlt: 1, anlage: 1 },
  s3a:      { n: "Säule 3a", zaehlt: 1, anlage: 1 },
  btc:      { n: "Krypto", zaehlt: 1, anlage: 1 },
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
/* Bewegungen auf Bankkonten: Buchungen, Umbuchungen, Daueraufträge. Sie werden aus den gespeicherten Daten abgeleitet,
   nie fest aufs Konto geschrieben. So stimmt der Stand auch, wenn eine Buchung geändert oder gelöscht wird.
   Der letzte bestätigte Stand gilt: Was bis dahin geschah, ist darin schon enthalten. */
const BEW = new WeakMap();
export function bewegungen(S, T) {
  const M = new Map(), dazu = (id, d, b, z) => { const L = M.get(id); if (L && d && b) L.push({ d, b, z: z || 0 }); };
  S.konten.forEach((a) => { if (!ARTEN[a.art].anlage) M.set(a.id, []); });
  S.einmal.forEach((e) => { if (e.ok) { dazu(e.von, e.d, -e.b, e.z); dazu(e.nach, e.d, e.b, e.z); } });
  const zu = subsVon(S); Object.keys(T).forEach((m) => T[m].forEach((x) => { const b = zu[x.c]; dazu(b ? b.konto : x.c === "lohn" ? S.kon.lohn : x.c === "ein" ? S.kon.ein : "", x.d, x.b, x.z); }));
  S.konten.forEach((a) => { if (M.has(a.id)) BEW.set(a, M.get(a.id).sort((x, y) => x.d.localeCompare(y.d))); });
}
export const seither = (a) => { const h = tag(); return rund((BEW.get(a) || []).reduce((s, x) => s + (x.d <= h && (x.d > a.d || (x.d === a.d && x.z && x.z >= (a.z || 0))) ? x.b : 0), 0)); };
export function standSetzen(a, b, d = tag()) { a.b = rund(b); a.d = d; a.z = d === tag() ? Date.now() : 0; a.h = (a.h || []).filter((x) => x.d !== d).concat({ d, b: a.b }).sort((x, y) => x.d.localeCompare(y.d)).slice(-800); }
export const kontoWert = (a, K, d) => ARTEN[a.art].anlage ? (a.pos || []).reduce((s, p) => s + posWert(p, K, d), 0) : rund(zahl(a.b) + seither(a));
export function vermoegen(S, K) {
  const z = S.konten.map((a) => ({ a, w: kontoWert(a, K) }));
  return { zeilen: z, total: z.reduce((s, x) => s + (ARTEN[x.a.art].zaehlt ? x.w : 0), 0) };
}
/* Geld, das in einem Depot liegt und noch nicht investiert ist, ist eine eigene Position. */
export const istRest = (p) => p.id.startsWith("bar-");
export const restVon = (a) => (a.pos || []).find(istRest) || null;
export function restSetzen(a, b) { const r = restVon(a); b = rund(Math.max(0, b)); if (r) { r.w = b; r.d = tag(); } else if (b >= .01) a.pos.push({ id: "bar-" + a.id, n: "Nicht investiert", k: "", stk: null, w: b, d: tag(), soll: 0, ek: 0, einst: null, kf: [], seit: tag() }); }
/* Rechnerische Anteile. Bei Fonds ohne Stückzahl ergeben sie sich aus Betrag und Kurs am Tag der Eingabe. */
export function anteile(p, K) { if (p.stk !== null && p.stk !== undefined) return p.stk; const k = p.k ? kursAm(K, p.k, p.d) : null; return k ? zahl(p.w) / k : zahl(p.w); }
/* Anteile an einem früheren Tag: spätere Käufe zählen noch nicht. */
export function anteileAm(p, K, d, start) { if (d < (p.seit || start)) return 0; return Math.max(0, anteile(p, K) - (p.kf || []).reduce((s, x) => s + (x.d > d ? x.s : 0), 0)); }
/* Entwicklung ab Start. w = Wert in Franken, r = Rendite in Prozent ohne Einfluss der Einzahlungen. */
export function entwicklung(posn, K, ab, start) {
  const P = posn.filter((p) => !istRest(p) && p.k && K.inst[p.k] && anteile(p, K) > 0), fest = posn.filter((p) => !P.includes(p)), tage = new Set();
  ab = ab < start ? start : ab;
  P.forEach((p) => K.inst[p.k].t.forEach((t) => { if (t >= ab) tage.add(t); }));
  const nurKrypto = P.length > 0 && P.every((p) => ANLAGEN[p.k].krypto), T = [...tage].sort().filter((t) => nurKrypto || ![0, 6].includes(new Date(t + "T12:00:00Z").getUTCDay())), L = [];
  let idx = 1, vor = null;
  T.forEach((t) => {
    if (vor) { let a = 0, b = 0; P.forEach((p) => { const n = anteileAm(p, K, vor, start); a += n * kursAm(K, p.k, vor); b += n * kursAm(K, p.k, t); }); if (a > 0) idx *= b / a; }
    const w = P.reduce((s, p) => s + anteileAm(p, K, t, start) * kursAm(K, p.k, t), 0) + fest.reduce((s, p) => s + (t >= (p.seit || start) ? posWert(p, K) : 0), 0);
    if (w > 0 || L.length) { L.push({ t, w, r: (idx - 1) * 100 }); vor = t; }
  });
  return L;
}
export function heute(posn, K) { return posn.reduce((s, p) => { const x = p.k ? K.inst[p.k] : null; if (!x || x.c.length < 2) return s; return s + posWert(p, K) * (1 - x.c[x.c.length - 2] / x.c[x.c.length - 1]); }, 0); }
/* Kontostände merken sich ihre früheren Werte. So lässt sich das Vermögen für jeden Tag berechnen. */
export function standMerken(S) {
  let neu = false;
  S.konten.forEach((a) => { if (ARTEN[a.art].anlage) return; a.h = a.h || []; const l = a.h[a.h.length - 1];
    if (l && l.d > a.d) { a.d = l.d; a.b = l.b; neu = true; } else if (!l || l.d < a.d || Math.abs(l.b - a.b) >= .005) { a.h = a.h.filter((x) => x.d !== a.d).concat({ d: a.d, b: rund(a.b) }).slice(-800); neu = true; } });
  return neu;
}
/* Kontostand für einen früheren Tag nachtragen. */
export function standNachtragen(a, d, b) { if (d >= a.d) return standSetzen(a, b, d); a.h = (a.h || []).filter((x) => x.d !== d).concat({ d, b: rund(b) }).sort((x, y) => x.d.localeCompare(y.d)).slice(-800); }
export function kontoAm(a, K, d, start) {
  if (ARTEN[a.art].anlage) return (a.pos || []).reduce((s, p) => s + (p.k && K.inst[p.k] && !istRest(p) ? anteileAm(p, K, d, start) * kursAm(K, p.k, d) : d >= (p.seit || start) ? posWert(p, K) : 0), 0);
  const h = a.h || [], L = BEW.get(a) || []; if (!h.length) return zahl(a.b);
  /* Vor dem ersten bekannten Stand wird mit den Buchungen zurückgerechnet. */
  if (d < h[0].d) return h[0].b - L.reduce((s, x) => s + (x.d > d && x.d <= h[0].d ? x.b : 0), 0);
  let w = h[0]; for (const x of h) { if (x.d > d) break; w = x; } return w.b + L.reduce((s, x) => s + (x.d > w.d && x.d <= d ? x.b : 0), 0);
}
/* Wert an jedem Kalendertag. je = Wert pro Konto in der Reihenfolge der Auswahl. */
export function tageswerte(konten, K, ab, start) {
  const L = [], heut = tag(), d = new Date(((ab > start ? ab : start)) + "T12:00:00Z"); if (!konten.length) return L;
  for (let i = 0; i < 4000; i++, d.setUTCDate(d.getUTCDate() + 1)) { const t = d.toISOString().slice(0, 10); if (t > heut) break; const je = konten.map((a) => (t === heut ? kontoWert(a, K) : kontoAm(a, K, t, start))); L.push({ t, je, w: je.reduce((s, x) => s + x, 0) }); }
  return L;
}
/* Worin und wo das investierte Geld steckt. */
export function verteilung(S, K, wie) {
  const o = {}, dazu = (k, w) => { if (w > .005) o[k] = (o[k] || 0) + w; };
  S.konten.filter((a) => ARTEN[a.art].anlage).forEach((a) => (a.pos || []).forEach((p) => {
    const w = posWert(p, K), x = ANLAGEN[p.k];
    if (wie === "konto") dazu(a.id, w);
    else if (wie === "gruppe") dazu(istRest(p) ? "cash" : x ? x.g : "sonst", w);
    else { const l = x && !istRest(p) ? x.l : {}, s = Object.values(l).reduce((q, v) => q + v, 0); if (!s) dazu("ohne", w); else Object.keys(l).forEach((q) => dazu(q, w * l[q] / s)); }
  }));
  return Object.entries(o).map(([k, w]) => ({ k, w })).sort((a, b) => b.w - a.w);
}
/* Einzahlung verbuchen. n = gekaufte Anteile je Position, rest = Geld, das danach uninvestiert bleibt. */
export function einzahlen(a, K, o) {
  const r = restVon(a), topf = o.b + (r ? r.w : 0), ganz = a.pos.filter((p) => !istRest(p) && p.stk !== null), betraege = a.pos.filter((p) => !istRest(p) && p.stk === null);
  if (ganz.length) {
    const rest = Math.min(Math.max(0, o.rest), topf), G = ganz.map((p) => ({ p, n: zahl(o.n[p.id]), k: (p.k ? kursAm(K, p.k, o.d) : 0) || p.ek || 1 })).filter((x) => x.n > 0), s = G.reduce((q, x) => q + x.n * x.k, 0);
    if (!G.length) { restSetzen(a, topf); return; }
    G.forEach((x) => { const kosten = (topf - rest) * x.n * x.k / s, vorher = x.p.stk;
      x.p.stk = +(x.p.stk + x.n).toFixed(8); x.p.ek = kosten / x.n; if (!vorher && x.p.einst === null) x.p.einst = 0; if (x.p.einst !== null) x.p.einst = rund(x.p.einst + kosten);
      if (!vorher) { x.p.seit = o.d; x.p.kf = []; } else { x.p.kf = (x.p.kf || []).concat({ d: o.d, s: x.n }); if (o.d < x.p.seit) x.p.seit = o.d; } });
    restSetzen(a, rest);
  } else {
    const W = betraege.map((p) => posWert(p, K)), S1 = betraege.reduce((q, p) => q + p.soll, 0), S0 = W.reduce((q, w) => q + w, 0);
    betraege.forEach((p, i) => { const teil = o.b * (S1 > 0 ? p.soll / S1 : S0 > 0 ? W[i] / S0 : 1 / betraege.length), kd = p.k ? kursAm(K, p.k, o.d) : 0, kh = p.k ? kursAm(K, p.k) : 0, leer = !(W[i] > 0);
      if (teil <= 0) return;
      p.w = W[i] + (kd && kh ? teil / kd * kh : teil); p.d = tag(); if (leer && p.einst === null) p.einst = 0; if (p.einst !== null) p.einst = rund(p.einst + teil);
      if (leer) { p.seit = o.d; p.kf = []; } else p.kf = (p.kf || []).concat({ d: o.d, s: kd ? teil / kd : teil }); });
  }
}
/* Einmalige Umstellung: Depots führen nur ganze Anteile, der Rest wird als Geld ausgewiesen. Der Gesamtwert bleibt gleich. */
export function ganzeAnteile(a, K) {
  if (a.art !== "depot") return false; let rest = 0, neu = false;
  a.pos.forEach((p) => {
    if (istRest(p) || !p.k || ANLAGEN[p.k].ref || ANLAGEN[p.k].krypto) return;
    const kurs = kursAm(K, p.k), n = anteile(p, K); if (!kurs) return;
    if (p.stk !== null && Number.isInteger(p.stk)) return;
    const g = Math.floor(n + 1e-6), b = (n - g) * kurs, w = n * kurs;
    if (p.einst !== null && w > 0) p.einst = rund(p.einst * (1 - b / w));
    p.stk = g; p.w = 0; rest += b; neu = true;
  });
  if (neu && rest >= .01) { const r = restVon(a); restSetzen(a, rest + (r ? r.w : 0)); }
  return neu;
}
/* Vorschlag beim Verbuchen einer Einzahlung: nur ganze Anteile, immer dort, wo am meisten zum Ziel fehlt. */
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

/* Jede Anlage und jedes Konto behält überall dieselbe Farbe. */
export function farbenVergeben(S) {
  const wunsch = { bar: 0, depot: 1, s3a: 2, btc: 3, gebunden: 8, steuer: 8 }, weg = new Set(S.konten.map((a) => a.f).filter((f) => f !== null)); let neu = false;
  S.konten.forEach((a) => { if (a.f !== null) return; let f = wunsch[a.art]; if (f !== 8 && weg.has(f)) { const frei = [4, 5, 6, 7, 1, 2, 3, 0].find((x) => !weg.has(x)); if (frei !== undefined) f = frei; } a.f = f; weg.add(f); neu = true; });
  return neu;
}

/* ---------- Budget und Ausgaben ---------- */
/* Betrag, der in einem Monat gilt: letzter Schritt mit «ab» vor oder in diesem Monat. */
export function stufe(L, m) { let b = 0, t = ""; (L || []).forEach((s) => { if (s.ab <= m && s.ab >= t) { b = zahl(s.b); t = s.ab; } }); return b; }
export function stufeSetzen(L, m, b) { return (L || []).filter((s) => s.ab !== m).concat({ ab: m, b }).sort((x, y) => x.ab.localeCompare(y.ab)); }
export const subsVon = (S) => { const o = Object.create(null); S.budgets.forEach((b) => b.subs.forEach((s) => { o[s.id] = b; })); return o; };
/* Kategorien, die Version 16 ergänzt. Dritter Wert = Name, dann bisherige Kategorie, aus der sie entstanden ist. */
export const NEUEKAT = [
  ["wohnen", "inet", "Internet und TV", "neben"],
  ["haushalt", "take", "Take-away und Kantine", "resto"], ["haushalt", "drog", "Drogerie", "essen"], ["haushalt", "garten", "Garten und Baumarkt", "heim"],
  ["auto", "park", "Parkieren", "autofix"], ["auto", "autoab", "Versicherung und Steuern Auto", "autofix"],
  ["freizeit", "hobby", "Hobby", "frei"], ["freizeit", "sport", "Sport und Fitness", "frei"], ["freizeit", "games", "Games", "frei"], ["freizeit", "ausgang", "Ausgang und Bars", "resto"], ["freizeit", "pflege", "Coiffeur und Pflege", "kleid"],
  ["abos", "stream", "Streaming und Musik", "handy"], ["abos", "soft", "Software und Apps", "handy"], ["abos", "elek", "Elektronik", "heim"], ["abos", "gesch", "Geschenke und Spenden", "divers"], ["abos", "bild", "Bücher und Bildung", "frei"], ["abos", "bargeld", "Bargeldbezug", "divers"], ["abos", "geb", "Gebühren und Post", "divers"]
];
const UMBENANNT = { neben: ["Strom, Internet, Serafe", "Strom, Nebenkosten, Serafe"], resto: ["Restaurant und Take-away", "Restaurant"], autofix: ["Service, Steuern, Parkieren", "Service und Reparatur"], frei: ["Freizeit", "Kino, Konzerte, Ausflüge"], kleid: ["Kleider und Pflege", "Kleider und Schuhe"], handy: ["Handy und Abos", "Handy"] };
export function kategorienErgaenzen(S) {
  if (S.kat >= 16) return false; const da = subsVon(S);
  NEUEKAT.forEach(([b, id, n]) => { const B = S.budgets.find((x) => x.id === b); if (B && !da[id] && B.subs.length < 30) B.subs.push({ id, n, l: 0 }); });
  S.budgets.forEach((b) => b.subs.forEach((q) => { const u = UMBENANNT[q.id]; if (u && q.n === u[0]) q.n = u[1]; }));
  S.kat = 16; return true;
}
export const ELTERN = Object.fromEntries(NEUEKAT.map((x) => [x[1], x[3]]));
/* Lohn eines Monats: was im Kontoauszug steht, sonst der letzte bekannte. Ein 13. Monatslohn zählt nicht als üblicher Lohn. Ohne Auszug gilt der Lohn aus dem Finanzprofil. */
export function lohnFuer(S, T, m) {
  const summe = (q) => (T[q] || []).reduce((s, x) => s + (x.c === "lohn" ? x.b : 0), 0), da = summe(m); if (da > 0) return rund(da);
  const M = Object.keys(T).filter((q) => q <= m && summe(q) > 0).sort().slice(-3), c = M[M.length - 1], st = S.lohn.filter((x) => x.ab <= m).sort((x, y) => x.ab.localeCompare(y.ab)).pop();
  if (c && (!st || st.ab <= c)) { const W = M.map(summe), l = W[W.length - 1], v = W[W.length - 2]; return rund(v && l > v * 1.5 ? v : l); }
  return st ? st.b : 0;
}
export function monatsbild(S, tx, m) {
  const sub = {}, zu = subsVon(S); let ein = 0, unklar = 0, umb = 0;
  tx.forEach((x) => {
    if (x.c === "lohn" || x.c === "ein") ein += x.b;
    else if (x.c === "umb") umb++;
    else if (zu[x.c]) sub[x.c] = (sub[x.c] || 0) - x.b;
    else if (x.b < 0) unklar -= x.b;
  });
  const B = S.budgets.map((b) => {
    const voll = stufe(b.soll, m), nb = Math.min(zahl(b.nb), voll);
    return { b, voll, soll: rund(voll - nb), nb, ist: rund(b.subs.reduce((s, q) => s + (sub[q.id] || 0), 0)) };
  });
  const z = B.filter((x) => !x.b.reserve);
  return { B, sub, unklar: rund(unklar), umb, ein: rund(ein), lohn: 0,
    ist: rund(z.reduce((s, x) => s + x.ist, 0) + unklar), soll: rund(z.reduce((s, x) => s + x.soll, 0)) };
}

/* ---------- Umbuchungen und Daueraufträge verbuchen ---------- */
export const steht_aus = (e) => !e.ok && !e.aus;
/* Geld in eine Anlage legen. Depot: bleibt vorerst «Nicht investiert». Säule 3a und Krypto: gilt als zum Tageskurs gekauft. */
export function einbuchen(a, K, b, d) {
  if (!ARTEN[a.art].anlage) return ""; const P = a.pos.filter((p) => !istRest(p));
  if (a.art === "depot" && (!P.length || P.some((p) => p.stk !== null))) { const x = restVon(a); restSetzen(a, b + (x ? x.w : 0)); return "Liegt als «Nicht investiert» im Depot"; }
  if (!P.length) return null; const kr = P.find((p) => p.stk !== null);
  if (kr) { const k = kr.k ? kursAm(K, kr.k, d) : 0; if (!k) return null; einzahlen(a, K, { b, d, n: { [kr.id]: +(b / k).toFixed(8) }, rest: 0 }); return "Kaufmenge nach Tageskurs geschätzt"; }
  einzahlen(a, K, { b, d, n: {}, rest: 0 }); return "Nach Aufteilung verteilt";
}
/* Geld aus einer Anlage nehmen: zuerst das nicht investierte, dann anteilig verkaufen. null = es reicht nicht. */
export function auszahlen(a, K, b, d) {
  if (!ARTEN[a.art].anlage) return ""; if (kontoWert(a, K) + .01 < b) return null;
  const x = restVon(a), bar = x ? x.w : 0, ausBar = Math.min(bar, b), offen = b - ausBar; if (offen < .005) { restSetzen(a, bar - ausBar); return "Aus dem nicht investierten Geld"; }
  const P = a.pos.filter((p) => !istRest(p) && posWert(p, K) > 0).map((p) => ({ p, k: (p.k ? kursAm(K, p.k) : 0) || p.ek || 0, w: posWert(p, K), n: 0, ganz: p.stk !== null && !(ANLAGEN[p.k] || {}).krypto })), W = P.reduce((s, q) => s + q.w, 0); let erloes = 0;
  P.forEach((q) => { const teil = offen * q.w / W; if (q.ganz && q.k) { q.n = Math.min(q.p.stk, Math.floor(teil / q.k)); erloes += q.n * q.k; } else erloes += teil; });
  while (erloes < offen - .005) { const L = P.filter((q) => q.ganz && q.k && q.n < q.p.stk); if (!L.length) return null; const fehlt = offen - erloes, g = L.filter((q) => q.k >= fehlt).sort((u, v) => u.k - v.k)[0] || L.sort((u, v) => v.k - u.k)[0]; g.n++; erloes += g.k; }
  const T1 = [];
  P.forEach((q) => { const p = q.p, teil = q.ganz && q.k ? q.n / p.stk : Math.min(1, offen / W); if (!(teil > 0)) return; const weg = anteile(p, K) * teil; if (p.einst !== null) p.einst = rund(p.einst * (1 - teil));
    p.kf = (p.kf || []).concat({ d, s: -weg }); if (p.stk !== null) { p.stk = +(p.stk - weg).toFixed(8); if (q.ganz) T1.push(q.n + " " + p.n); } else { p.w = q.w * (1 - teil); p.d = tag(); } });
  restSetzen(a, bar - ausBar + Math.max(0, erloes - offen)); return (T1.length ? "Verkauf geschätzt: " + T1.join(", ") : "Anteilig verkauft").slice(0, 200);
}
/* Eine Umbuchung ausführen. Bankkonten folgen über bewegungen(), Anlagen werden hier angepasst. */
export function ausfuehren(S, K, e) {
  const v = S.konten.find((a) => a.id === e.von), z = S.konten.find((a) => a.id === e.nach), T1 = []; if (!v && !z) return "Das Konto fehlt.";
  if (z && ARTEN[z.art].anlage && !(z.art === "depot" || z.pos.some((p) => !istRest(p) && (p.stk === null || kursAm(K, p.k, e.d))))) return z.n + " hat noch keine Position mit Kurs.";
  if (v) { const x = auszahlen(v, K, e.b, e.d); if (x === null) return "Auf " + v.n + " liegt zu wenig Geld."; if (x) T1.push(x); }
  if (z) { const x = einbuchen(z, K, e.b, e.d); if (x) T1.push(x); }
  e.ok = 1; e.info = T1.join(". ").slice(0, 200); return "";
}
export function rueckgaengig(S, K, e) {
  const v = S.konten.find((a) => a.id === e.von), z = S.konten.find((a) => a.id === e.nach);
  if (z && ARTEN[z.art].anlage && auszahlen(z, K, e.b, tag()) === null) return "Auf " + z.n + " liegt zu wenig Geld."; if (v && ARTEN[v.art].anlage) { const x = restVon(v); restSetzen(v, e.b + (x ? x.w : 0)); }
  e.ok = 0; if (e.da) e.aus = 1; return "";
}
/* Alles verbuchen, was bis heute fällig ist. Jeder Dauerauftrag hat pro Monat eine feste Kennung, darum wird nie etwas doppelt verbucht. */
export function faellig(S, K) {
  const h = tag(), da = new Set(S.einmal.map((e) => e.id)), L = [], P = []; let neu = false;
  S.konten.forEach((a) => { if (!a.auto) return; for (let m = a.auto.slice(0, 7), i = 0; m <= h.slice(0, 7) && i < 60; m = mPlus(m, 1), i++) {
    const letzter = new Date(+m.slice(0, 4), +m.slice(5), 0).getDate(), d = m + "-" + p2(Math.min(a.tag || 1, letzter)), b = stufe(a.plan, m), id = "da-" + a.id.slice(0, 28) + "-" + m; if (d <= a.auto || d > h || !(b > 0) || da.has(id)) continue;
    S.einmal.push({ id, m, d, n: "Dauerauftrag", b, von: a.von === a.id ? "" : a.von, nach: a.id, auto: 1, ok: 0, da: 1, aus: 0, z: 0, info: "" }); da.add(id); neu = true; } });
  S.einmal.filter((e) => steht_aus(e) && e.auto && e.d && e.d <= h).sort((x, y) => x.d.localeCompare(y.d)).forEach((e) => { const f = ausfuehren(S, K, e); if (f) P.push({ e, f }); else { L.push(e); neu = true; } });
  return { L, P, neu };
}
/* Was pro Monat auf welches Konto gespart werden muss, damit alle Ziele mit Termin aufgehen. */
export function zielBedarf(S, K) {
  const m = mPlus(monat(), 1); return S.konten.map((a) => { const L = kontoZiele(S, K, a, S.ziele).filter((x) => x.noetig > 0 && x.z.bis >= m); return { a, b: bedarf(L, m), plan: stufe(a.plan, m), ziele: L.map((x) => x.z.n), bis: L.map((x) => x.z.bis).sort().pop() }; }).filter((x) => x.b > 0);
}

/* ---------- Prognose ---------- */
/* Erwartete Rendite einer Anlage: eigene Angabe, sonst der allgemeine Wert. Krypto zählt ohne Angabe mit 0. */
export const renditeVon = (a, S) => (a.r !== null && a.r !== undefined ? a.r : a.art === "btc" ? 0 : zahl(S.annahmen.r));
/* Monat für Monat: Rendite, Sparplan, geplante Umbuchungen und einmalige Kosten. */
export function prognose(S, K, o) {
  const jetzt = o.ab || monat(), n = o.jahre * 12, r = (o.r || 0) / 100, inf = (o.teuerung || 0) / 100;
  const A = S.konten.map((a) => ({ a, w: Math.max(kontoWert(a, K), 0) })), nach = {};
  A.forEach((x) => { nach[x.a.id] = x; });
  const erstes = A.find((x) => x.a.art === "depot") || A.find((x) => x.a.art === "bar");
  const monate = [jetzt], reihen = A.map((x) => [x.w]); let ein = A.reduce((s, x) => s + (ARTEN[x.a.art].zaehlt ? x.w : 0), 0); const eigen = [ein];
  for (let i = 1; i <= n; i++) {
    const m = mPlus(jetzt, i);
    A.forEach((x) => {
      const j = ARTEN[x.a.art].anlage ? (o.r === undefined ? Math.max(-90, renditeVon(x.a, S) + (o.plus || 0)) / 100 : x.a.art === "btc" ? 0 : r) : x.a.art === "bar" || x.a.art === "steuer" ? zahl(x.a.zins) / 100 : 0;
      x.w *= Math.pow(1 + j, 1 / 12);
      const f = stufe(x.a.plan, m); x.w += f; if (ARTEN[x.a.art].zaehlt) ein += f;
      /* Kommt das Geld von einem anderen Sparkonto, fehlt es dort. Das Lohnkonto füllt sich dagegen jeden Monat neu. */
      const q = x.a.von && x.a.von !== S.kon.lohn && x.a.von !== x.a.id ? nach[x.a.von] : null; if (q && f) { const g = Math.min(f, Math.max(0, q.w)); q.w -= g; if (ARTEN[q.a.art].zaehlt) ein -= g; }
    });
    if (o.extra && erstes) { erstes.w += o.extra; ein += o.extra; }
    (S.einmal || []).forEach((e) => {
      if (!steht_aus(e) || (e.m !== m && !(i === 1 && e.d && e.m === jetzt))) return;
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
/* Ziele. Jedes Ziel verteilt sich auf ein oder mehrere Konten (p = Anteil in Prozent).
   Ohne Rendite gerechnet, damit es nicht zu optimistisch ist. Ziele auf demselben Konto teilen sich das Guthaben:
   Ziele ohne Termin (z. B. der Notgroschen) sind zuerst reserviert, danach kommt das frühste Datum. So zählt kein Franken doppelt. */
const abstand = (bis) => (+bis.slice(0, 4) - +monat().slice(0, 4)) * 12 + +bis.slice(5) - +monat().slice(5);
function zielTeile(z) { const s = z.teile.reduce((q, t) => q + t.p, 0) || 1; let rest = z.b; return z.teile.map((t, i) => { const b = i === z.teile.length - 1 ? rund(rest) : rund(z.b * t.p / s); rest -= b; return { k: t.k, b, z }; }); }
/* Alle Teilziele eines Kontos mit Guthaben, Fehlbetrag und Sparrate. */
function kontoZiele(S, K, a, ziele) {
  const jetzt = monat(), voll = kontoWert(a, K), L = ziele.flatMap(zielTeile).filter((t) => t.k === a.id && t.b > 0).sort((x, y) => (x.z.bis || "").localeCompare(y.z.bis || "") || (x.z.id < y.z.id ? -1 : 1));
  let davor = 0, frei = 0;
  return L.map((t, i) => {
    const bis = t.z.bis, n = bis ? abstand(bis) : 0, x = { a, z: t.z, ziel: t.b, davor, n, einmal: 0, w: Math.max(0, Math.min(t.b, voll - davor)), noetig: 0, stand: 0 };
    if (!bis) frei += t.b;
    else {
      S.einmal.forEach((e) => { if (steht_aus(e) && (e.m > jetzt || (e.d && e.m === jetzt)) && e.m <= bis) x.einmal += (e.nach === a.id ? e.b : 0) - (e.von === a.id ? e.b : 0); });
      const verf = voll + x.einmal, hat = Math.min(t.b, i ? Math.max(0, verf - davor) : verf);
      if (n > 0) x.noetig = Math.max(0, Math.ceil((t.b - hat) / n - 1e-9));
      /* So viel muss am Stichtag auf dem Konto liegen: alle Ziele bis dann, plus was vom Notgroschen da ist. */
      x.stand = rund(davor - frei + t.b + Math.min(frei, Math.max(0, verf)));
    }
    davor += t.b; return x;
  });
}
const bedarf = (L, m) => L.reduce((s, x) => s + (x.z.bis >= m ? x.noetig : 0), 0);
export function zielStand(S, K, z) {
  const alle = S.ziele.filter((x) => x === z || x.id !== z.id).concat(S.ziele.includes(z) ? [] : [z]), T1 = [];
  z.teile.forEach((t) => { const a = S.konten.find((x) => x.id === t.k); if (!a) return; const L = kontoZiele(S, K, a, alle), x = L.find((y) => y.z === z); if (!x) return;
    let plan = 0, brauch = 0; for (let q = 1; q <= x.n; q++) { plan += stufe(a.plan, mPlus(monat(), q)); brauch += bedarf(L, mPlus(monat(), q)); }
    x.geplant = x.n > 0 ? plan / x.n : 0; x.bedarf = x.n > 0 ? brauch / x.n : 0; x.fehlt = Math.max(0, x.bedarf - x.geplant); x.andere = L.length > 1; T1.push(x); });
  if (!T1.length) return null;
  const o = { teile: T1, w: rund(T1.reduce((s, x) => s + x.w, 0)), noetig: T1.reduce((s, x) => s + x.noetig, 0), n: z.bis ? abstand(z.bis) : 0, m: null, fehlt: T1.reduce((s, x) => s + x.fehlt, 0) };
  o.da = o.w >= z.b - .01 && !(o.noetig > 0); o.vorbei = !!z.bis && o.n <= 0 && !o.da;
  if (!z.bis && !o.da) {
    const P = prognose(S, K, { r: 0, jahre: 15 }); let j = 0;
    /* Erst zählen, wenn der Betrag danach nicht mehr unter das Ziel fällt (z. B. wegen des Umzugs). */
    T1.forEach((x) => { const R1 = P.reihen[S.konten.indexOf(x.a)]; let q = R1.length; while (q > 0 && R1[q - 1] >= x.davor + x.ziel - .005) q--; j = Math.max(j, q); });
    o.m = j < P.monate.length ? P.monate[j] : null;
  }
  return o;
}
export const zieleTotal = (S, K) => S.konten.reduce((s, a) => s + bedarf(kontoZiele(S, K, a, S.ziele), mPlus(monat(), 1)), 0);
/* Dauerauftrag wo nötig erhöhen, damit alle Ziele auf dem Konto aufgehen. Höhere Beträge bleiben, danach gilt der bisherige Plan. */
export function planFuerZiele(S, K, a) {
  const L = kontoZiele(S, K, a, S.ziele).filter((x) => x.z.bis && x.noetig > 0), ab = mPlus(monat(), 1), alt = a.plan || [], M = new Set([ab]); if (!L.length) return alt;
  alt.forEach((s) => { if (s.ab > ab) M.add(s.ab); }); L.forEach((x) => M.add(mPlus(x.z.bis, 1)));
  const o = alt.filter((s) => s.ab < ab); let vor = stufe(o, ab);
  [...M].sort().forEach((m) => { const b = Math.max(stufe(alt, m), bedarf(L, m)); if (b !== vor || m === ab) o.push({ ab: m, b }); vor = b; });
  return o.slice(0, 60);
}
/* Angaben für die Steuerberechnung, soweit die App sie schon kennt. Die Säule 3a ist vom Vermögen ausgenommen. */
export function steuerBasis(S, K, t, T = {}) {
  let lohn = 0; for (let i = 1; i <= 12; i++) lohn += lohnFuer(S, T, t.j + "-" + p2(i));
  const verm = S.konten.filter((a) => a.art !== "s3a").reduce((s, a) => s + Math.max(0, kontoWert(a, K)), 0), a3 = plan3a(S, String(t.j));
  return { lohn: rund(lohn), eink: t.eink === null ? rund(lohn) : t.eink, konten: rund(verm), verm: Math.max(0, rund(verm + t.verm)), a3: Math.min(a3.s, a3.max || 0) };
}
/* Steuerrücklage: Was müsste heute auf der Seite liegen? Bezahlte Steuern des Jahres werden abgezogen. */
export function ruecklage(S, T) {
  const t = S.steuer, j = String(t.j), m = monat(), n = m.slice(0, 4) < j ? 0 : m.slice(0, 4) > j ? 12 : +m.slice(5), sub = subsVon(S);
  let bezahlt = 0; Object.keys(T).forEach((k) => { if (k >= j + "-01") T[k].forEach((x) => { if (sub[x.c] && sub[x.c].reserve) bezahlt -= x.b; }); });
  const da = S.konten.filter((a) => a.art === "steuer").reduce((s, a) => s + kontoWert(a, {}), 0), soll = Math.max(0, rund(t.b * n / 12 - bezahlt));
  return { proMonat: t.b / 12, n, soll, bezahlt: rund(bezahlt), da, fehlt: rund(soll - da), offen: Math.max(0, rund(t.b - bezahlt)) };
}
/* Säule 3a: eingeplante Einzahlung im Jahr gegen das Maximum. */
export function plan3a(S, jahr) {
  let s = zahl(S.max3a && S.max3a.neben);
  S.konten.filter((a) => a.art === "s3a").forEach((a) => { for (let i = 1; i <= 12; i++) s += stufe(a.plan, jahr + "-" + p2(i)); });
  return { s: rund(s), max: zahl(S.max3a && S.max3a.max) };
}

/* ---------- Gespeicherte Daten prüfen (auch bei Import aus einer Datei) ---------- */
const txt = (x, n = 80) => String(typeof x === "string" || typeof x === "number" ? x : "").replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, " ").trim().slice(0, n);
const idr = (x) => (typeof x === "string" && /^[a-z0-9_-]{1,40}$/i.test(x) && !(x in {}) && x !== "prototype" ? x : "");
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
    const o = { id: idr(a.id), n: txt(a.n, 50) || "Konto", art, plan: stufen(a.plan), f: Number.isInteger(a.f) && a.f >= 0 && a.f < 9 ? a.f : null, tag: Math.round(num(a.tag, 0, 31)) };
    if (ARTEN[art].anlage) {
      o.pos = liste(a.pos, 60).map((p) => { p = p || {};
        const q = { id: idr(p.id), n: txt(p.n, 90) || "Position", k: Object.prototype.hasOwnProperty.call(ANLAGEN, p.k) ? p.k : "", stk: p.stk === null || p.stk === undefined ? null : num(p.stk, 0), w: num(p.w, 0), d: dat(p.d) || tag(), soll: num(p.soll, 0, 100), ek: num(p.ek, 0), seit: dat(p.seit), kf: liste(p.kf, 600).map((x) => ({ d: dat(x && x.d), s: num(x && x.s) })).filter((x) => x.d) };
        q.einst = p.einst === null || p.einst === undefined ? null : num(p.einst, 0); return q; }).filter((p) => p.id);
    } else { o.b = num(a.b); o.zins = num(a.zins, 0, 20); o.d = dat(a.d) || tag(); o.z = num(a.z, 0, 1e14); o.h = liste(a.h, 800).map((x) => ({ d: dat(x && x.d), b: num(x && x.b) })).filter((x) => x.d).sort((x, y) => x.d.localeCompare(y.d)); }
    o.von = idr(a.von); o.auto = dat(a.auto);
    o.r = ARTEN[art].anlage && a.r !== null && a.r !== undefined ? num(a.r, -50, 50) : null;
    return o; }).filter((a) => a.id);
  S.budgets = liste(R.budgets, 40).map((b) => { b = b || {}; return { id: idr(b.id), n: txt(b.n, 50) || "Budget", konto: idr(b.konto), soll: stufen(b.soll), nb: num(b.nb, 0), reserve: b.reserve ? 1 : 0, subs: liste(b.subs, 40).map((s) => ({ id: idr(s && s.id), n: txt(s && s.n, 50) || "Kategorie", l: num(s && s.l, 0) })).filter((s) => s.id) }; }).filter((b) => b.id && b.subs.length);
  S.lohn = stufen(R.lohn); S.kat = num(R.kat, 0, 99); S.start = dat(R.start) || "2026-11-01"; S.v16 = R.v16 ? 1 : 0; S.kon = { lohn: idr(R.kon && R.kon.lohn), ein: idr(R.kon && R.kon.ein) };
  S.einmal = liste(R.einmal, 2000).map((e) => { e = e || {}; const d = dat(e.d); return { id: idr(e.id) || "e" + Math.random().toString(36).slice(2, 9), m: d ? d.slice(0, 7) : mon(e.m), d, auto: d && e.auto ? 1 : 0, ok: d && e.ok ? 1 : 0, da: e.da ? 1 : 0, aus: e.aus ? 1 : 0, z: num(e.z, 0, 1e14), info: txt(e.info, 200), n: txt(e.n, 60), b: num(e.b, 0), von: idr(e.von), nach: idr(e.nach) }; }).filter((e) => e.m && (e.von || e.nach));
  S.ziele = liste(R.ziele, 20).map((z) => { z = z || {}; return { id: idr(z.id) || "z" + Math.random().toString(36).slice(2, 9), n: txt(z.n, 50) || "Ziel", konto: idr(z.konto), b: num(z.b, 0), bis: mon(z.bis), teile: liste(z.teile, 12).map((t) => ({ k: idr(t && t.k), p: num(t && t.p, 0, 100) })).filter((t, i, L) => t.k && t.p > 0 && L.findIndex((q) => q && q.k === t.k) === i) }; });
  S.ziele.forEach((z) => { if (!z.teile.length && z.konto) z.teile = [{ k: z.konto, p: 100 }]; else if (z.teile.length) z.konto = z.teile[0].k; });
  const st = R.steuer && typeof R.steuer === "object" ? R.steuer : {}, frei0 = (x) => (x === null || x === undefined ? null : num(x, 0, 1e8));
  S.steuer = { b: num(st.b, 0, 1e7), j: Math.round(num(st.j, 0, 2100)) || +monat().slice(0, 4), auto: st.auto ? 1 : 0, ort: Math.round(num(st.ort, 0, 9999)), konf: ["roman", "protestant", "christ"].includes(st.konf) ? st.konf : "other", ziv: st.ziv === "m" ? "m" : "s", eink: frei0(st.eink), eink2: num(st.eink2, 0, 1e8), verm: num(st.verm), fahrt: num(st.fahrt, 0, 1e6), essen: num(st.essen, 0, 1e6), abz: num(st.abz, 0, 1e8) };
  S.max3a = { max: num(R.max3a && R.max3a.max, 0), neben: num(R.max3a && R.max3a.neben, 0) };
  S.annahmen = { r: num(R.annahmen && R.annahmen.r, 0, 15) || 5, jahre: num(R.annahmen && R.annahmen.jahre, 1, 45) || 10, teuerung: num(R.annahmen && R.annahmen.teuerung, 0, 10) };
  S.regeln = {}; if (R.regeln && typeof R.regeln === "object") Object.keys(R.regeln).slice(0, 1500).forEach((k) => { const c = idr(R.regeln[k]); if (c && k.length <= 60 && k !== "__proto__") S.regeln[k] = c; });
  S.verlauf = {}; if (R.verlauf && typeof R.verlauf === "object") Object.keys(R.verlauf).sort().slice(-900).forEach((k) => { if (dat(k)) S.verlauf[k] = num(R.verlauf[k]); });
  return S;
}
export const txPruefen = (L) => liste(L, 3000).map((x) => { x = x || {}; return { i: idr(x.i), d: dat(x.d), b: num(x.b), t: txt(x.t, 90), c: idr(x.c) || "unk", m: x.m ? 1 : 0, ...(x.z > 0 ? { z: num(x.z, 0, 1e14) } : {}) }; }).filter((x) => x.i && x.d && x.b);
