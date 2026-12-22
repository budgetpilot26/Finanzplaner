/* REGELN: liest die CSV-Dateien der Bank und ordnet Buchungen zu. Alles passiert im Browser, nichts wird hochgeladen. */
import { p2, ELTERN } from "./rechnen.js";

/* Umlaute und Akzente vereinheitlichen, damit «Bäckerei» und «BAECKEREI» gleich sind. */
export const falten = (t) => String(t).toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/* Reihenfolge zählt: die erste passende Regel gewinnt. Eigene Korrekturen in der App gehen immer vor. */
export const REGELN = [
  ["umb", /uebertrag|umbuchung|eigenes konto|sparkonto|steuerkonto|gemeinschaftskonto|yuh ?& ?me|kreditkarten?(abrechnung|rechnung|zahlung)|viseca|swisscard|corner ?card|top ?card|cembra|ihre (ein)?zahlung|zahlung dankend|viac|finpension|frankly|saeule 3|\b3a\b|terzo vorsorge|wir bank vorsorge|saxo|swissquote|relai|swiss ?life/],
  ["steuer", /steuerverwaltung|steueramt|gemeindesteuer|staatssteuer|bundessteuer|kantonale steuer|steuerrechnung/],
  ["miete", /mietzins|\bmiete\b|liegenschaft|immobilien|hausverwaltung|wohnungsverwaltung|kostgeld/],
  ["inet", /\binternet\b|init7|quickline|teleclub|improware|blue tv|zattoo|\btv abo/],
  ["neben", /serafe|\b(ebl|iwb|ewz|bkw|ewb|primeo|elektra)\b|stromrechnung|nebenkosten/],
  ["kk", /krankenkasse|krankenvers|helsana|\bcss\b|sanitas|swica|concordia|visana|groupe mutuel|assura|\bkpt\b|sympany|atupri|\boekk\b|egk\b/],
  ["hund", /fressnapf|qualipet|tierarzt|tierklinik|kleintier|meiko|zooplus|hundeschule|hundesteuer|petfriends/],
  ["arzt", /apotheke|pharmacie|amavita|sunstore|topwell|coop vitality|zahnarzt|zahnaerzt|dentist|arztpraxis|\barzt\b|\bdr\.? med\b|spital|klinik|physio|fielmann|visilab|mcoptic|optiker/],
  ["tank", /tankstelle|\bshell\b|\bbp\b|\bavia\b|agrola|migrol\b|socar|\besso\b|tamoil|ruedi ruessel|benzin|\beni\b|\bjet\b|ladestation|move mobility/],
  ["park", /parkhaus|parking|parkingpay|easypark|parkuhr|\bpark\b.*(ag|sa)/],
  ["autoab", /strassenverkehr|motorfahrzeug|autosteuer|autoversicherung|\bmfk\b|vignette/],
  ["autofix", /garage|\bamag\b|\bpneu|autowasch|car ?wash|emil frey|\btcs\b/],
  ["vers", /versicherung|\baxa\b|mobiliar|allianz|baloise|\bbasler\b|helvetia|generali|vaudoise|zurich vers|\bsmile\b|rechtsschutz|haftpflicht|hausrat/],
  ["stream", /netflix|disney|spotify|deezer|youtube|prime video|amazon prime|dazn|audible|patreon|twitch|apple (music|tv)|sky ?show|paramount/],
  ["soft", /apple\.com|itunes|icloud|google (play|one|storage)|adobe|microsoft|dropbox|openai|chatgpt|anthropic|claude\.ai|github|notion|canva/],
  ["handy", /swisscom|sunrise|\bsalt\b|\bwingo\b|yallo|digitec connect|galaxus mobile|aldi suisse mobile|lebara/],
  ["oev", /\bsbb\b|\bcff\b|\bbls\b|\bbvb\b|\bblt\b|\bzvv\b|\btnw\b|postauto|fairtiq|halbtax|\bga travelcard|mobility|\btaxi\b|\buber\b(?! ?eats)|\btier\b mobility|\blime\b|pubibike|publibike/],
  ["take", /burger king|mc ?donald|kebab|\bdoener|take ?away|uber ?eats|just ?eat|eat\.ch|smood|domino|subway|imbiss|\bkfc\b|holy cow|five guys|kantine|mensa|\bsv \(?schweiz|eldora|compass group|starbucks|dean ?& ?david/],
  ["ausgang", /\bbar\b|\bpub\b|nachtclub|night ?club|diskothek|disco\b|lounge|brauerei/],
  ["resto", /restaurant|\bresto\b|pizz|burger|sushi|\bcafe\b|bistro|brasserie|gasthof|gasthaus|wirtshaus|kaffee|vapiano|tibits|trattoria|osteria|ristorante/],
  ["drog", /\bdm drogerie|drogerie|mueller ag|import parfumerie|marionnaud|douglas/],
  ["essen", /migros|\bcoop\b|denner|\baldi\b|\blidl\b|\bvolg\b|\bspar\b|\blandi\b|baeckerei|backerei|konditorei|metzgerei|kaeserei|hofladen|too good to go|migrolino|pronto|k ?kiosk|\bkiosk\b|\bavec\b|brezelkoenig|manor food|alnatura|sutter begg|bio partner/],
  ["ferien", /hotel|booking\.com|airbnb|easyjet|\bswiss (int|air)|edelweiss|ryanair|lufthansa|\bflug|reisebuero|\btui\b|hotelplan|kuoni|ferienwohnung|expedia|camping|europcar|\bsixt\b|hertz|flixbus|trainline|\bhostel|airport|flughafen/],
  ["pflege", /coiffeur|friseur|barber|kosmetik|nagelstudio|massage/],
  ["kleid", /\bh ?& ?m\b|\bzara\b|uniqlo|zalando|about you|\bc ?& ?a\b|\bpkz\b|globus|jelmoli|schuh|dosenbach|ochsner(?! sport)|\bbata\b|\bmango\b|snipes|blue tomato|bershka|\bnike\b|adidas|\bpuma\b|levi'?s|snkrs|foot ?locker|jack ?& ?jones/],
  ["elek", /\bfust\b|interdiscount|digitec|brack|media ?markt|mobilezone|apple store|fnac/],
  ["garten", /hornbach|\bjumbo\b|\bobi\b|bauhaus|do ?it ?\+? ?garden|gartencenter/],
  ["heim", /\bikea\b|micasa|conforama|interio|moebel|\bjysk\b|pfister|livique|galaxus|\bmanor\b|\btemu\b|amazon/],
  ["games", /\bsteam|playstation|nintendo|xbox|epic games|riot games|blizzard/],
  ["sport", /fitness|\bgym\b|decathlon|sportxx|ochsner sport|intersport|schwimmbad|hallenbad|bergbahn|skigebiet|skipass|tennis|kletter|velo|bike/],
  ["hobby", /\bverein\b|\bclub\b|bastel|modellbau|musikhaus|foto|angel|fischer(ei|patent)|creativa|brettspiel/],
  ["bild", /orell fuessli|thalia|ex libris|buchhand|udemy|coursera|kursgebuehr|schule|fhnw|universitaet/],
  ["frei", /\bkino\b|cinema|pathe|theater|konzert|ticketcorner|eventfrog|starticket|museum|\bzoo\b|bowling|therme|aquabasilea|europa-?park|swisslos/],
  ["bargeld", /bancomat|bargeld|geldautomat|\batm\b|bezug/],
  ["geb", /gebuehr|kontofuehrung|die post\b|post ch|spesen/],
  ["gesch", /\bspende|geschenk|blumen|fleurop/]
];
const LOHN = /\blohn|salaer|gehalt|salary|payroll/;
const FUELL = /\b(kartenzahlung|zahlung|zahlungen|einkauf|kauf|dienstleistung|debit|visa|mastercard|maestro|twint|lsv|ebill|dauerauftrag|gutschrift|belastung|lastschrift|e-banking|auftrag|vergueting|verguetung|vom|von|an|bei|am|in|der|die|das|ch|che|ag|gmbh|sa|sarl|online|karte|karten|nr|card|payment|pos|kontaktlos|chf|eur|usd|x+)\b/g;
export const schluessel = (t) => {
  const f = falten(t), k = f.replace(/[0-9]+/g, " ").replace(/[^a-z& ]/g, " ").replace(FUELL, " ").replace(/\s+/g, " ").trim().split(" ").filter((w) => w.length > 1).slice(0, 2).join(" ");
  return (k || f.replace(/[^a-z0-9 ]/g, "").trim().slice(0, 20)).slice(0, 60);
};
export function einordnen(text, b, regeln, subs) {
  const k = schluessel(text), g = Object.prototype.hasOwnProperty.call(regeln, k) ? regeln[k] : "";
  if (g && (subs[g] || g === "umb" || (b > 0 && (g === "ein" || g === "lohn")))) return g;
  const f = falten(text);
  if (b > 0 && LOHN.test(f)) return "lohn";
  for (const [c, re] of REGELN) if (re.test(f)) return c === "umb" || subs[c] ? c : subs[ELTERN[c]] ? ELTERN[c] : "unk";
  return b > 0 ? "ein" : "unk";
}

/* ---------- CSV lesen ---------- */
export function datum(s) {
  s = String(s === undefined || s === null ? "" : s).trim(); let m, j, mo, t;
  if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?!\d)/))) [, j, mo, t] = m;
  else if ((m = s.match(/^(\d{1,2})[.\/](\d{1,2})[.\/](\d{4}|\d{2})(?!\d)/))) { t = m[1]; mo = m[2]; j = m[3].length === 2 ? "20" + m[3] : m[3]; }
  else if ((m = s.match(/^(20\d{2})(\d{2})(\d{2})$/))) [, j, mo, t] = m;
  else return "";
  if (+mo < 1 || +mo > 12 || +t < 1 || +t > new Date(+j, +mo, 0).getDate() || +j < 2000 || +j > 2100) return "";
  return j + "-" + p2(+mo) + "-" + p2(+t);
}
export function betrag(s) {
  let t = String(s === undefined || s === null ? "" : s).replace(/[\s\u00a0\u202f]/g, "").replace(/^(CHF|EUR|USD|Fr\.?)/i, "").replace(/(CHF|EUR|USD|Fr\.?)$/i, "");
  const neg = /^[-−–(]/.test(t) || /[-−–)]$/.test(t);
  t = t.replace(/^[-−–+(]|[-−–)]$/g, "").replace(/['’`´]/g, "");
  if (!/^\d[\d.,]*$/.test(t)) return NaN;
  const k = t.lastIndexOf(","), p = t.lastIndexOf(".");
  if (k >= 0 && p >= 0) t = k > p ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
  else if (k >= 0 || p >= 0) { const z = k >= 0 ? "," : ".", T = t.split(z); t = T.length === 2 && T[1].length !== 3 ? T.join(".") : T.join(""); }
  const v = parseFloat(t); return isFinite(v) ? (neg ? -v : v) : NaN;
}
export function csvZeilen(text) {
  text = text.replace(/^\uFEFF/, "").replace(/^sep=.\r?\n/i, "");
  const kopf = text.split(/\r?\n/).filter((l) => l.trim()).slice(0, 25);
  let sep = ";", best = -1; [";", ",", "\t"].forEach((s) => { const n = kopf.filter((l) => l.split(s).length > 2).length * 100 + kopf.reduce((a, l) => a + l.split(s).length, 0); if (n > best) { best = n; sep = s; } });
  const Z = []; let z = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"' && f.trim() === "") { q = true; f = ""; }
    else if (c === sep) { z.push(f); f = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; z.push(f); Z.push(z); z = []; f = ""; if (Z.length > 20000) break; }
    else f += c; }
  if (f !== "" || z.length) { z.push(f); Z.push(z); }
  return Z.map((r) => r.map((c) => c.trim())).filter((r) => r.some((c) => c));
}
/* Findet Kopfzeile und Spalten. Rückgabe: Spaltennummern, -1 = nicht gefunden. */
export function spalten(Z) {
  let hi = -1;
  for (let i = 0; i < Math.min(Z.length - 1, 40); i++) { if (Z[i].filter(Boolean).length >= 3 && !Z[i].some((c) => datum(c)) && Z.slice(i + 1, i + 4).some((r) => r.some((c) => datum(c)))) hi = i; if (Z[i].some((c) => datum(c)) && hi >= 0) break; }
  const breite = Z.slice(0, 60).reduce((m, r) => Math.max(m, r.length), 1), H = Array.from({ length: breite }, (_, i) => (hi >= 0 && Z[hi][i]) || ""), h = H.map(falten), D = Z.slice(hi + 1);
  const suche = (...R) => { for (const re of R) { const i = h.findIndex((x) => re.test(x) && !/waehrung|currency|saldo|balance|kurs|rate|gebuehr|fee/.test(x)); if (i >= 0) return i; } return -1; };
  const dicht = (f) => { for (let c = 0; c < breite; c++) { const n = D.slice(0, 20).filter((r) => f(r[c] || "", c)).length; if (n && n >= Math.min(D.length, 20) * .6) return c; } return -1; };
  let d = suche(/einkaufsdatum|transaktionsdatum|transaction date/, /buchungsdatum|booking date|completed/, /datum|\bdate\b/, /valuta/); if (d < 0) d = dicht((x) => datum(x));
  let aus = suche(/^belastung|^lastschrift|^debit$|^soll$|ausgang|^debit/), ein = suche(/^gutschrift|^credit$|^haben$|eingang|^credit/); if (aus < 0 || ein < 0) aus = ein = -1;
  let a = -1; if (aus < 0) { a = suche(/betrag.*chf|chf.*betrag|amount.*chf/, /^betrag$/, /^betrag|^amount|^umsatz/, /betrag|amount/); if (a < 0) a = dicht((x, c) => c !== d && /\d[.,]\d{2}$/.test(x.replace(/[-−)]$/, "")) && !isNaN(betrag(x))); }
  const t = []; h.forEach((x, i) => { if (![d, a, aus, ein].includes(i) && /beschreibung|buchungstext|\btext|avisierung|mitteilung|haendler|empfaenger|\bname|merchant|description|details|verwendungszweck|activity name|zahlungsgrund/.test(x) && !/kategorie|category|nummer|number/.test(x)) t.push(i); });
  if (!t.length) { const c = dicht((x, i) => ![d, a, aus, ein].includes(i) && x.length > 5 && !datum(x) && isNaN(betrag(x))); if (c >= 0) t.push(c); }
  return { hi, H, d, a, aus, ein, t: t.slice(0, 3) };
}
const streu = (s) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
export function buchungen(Z, sp, umkehren) {
  const L = [], zaehler = {};
  if (sp.d < 0 || (sp.a < 0 && sp.aus < 0)) return L;
  Z.slice(sp.hi + 1).forEach((r) => {
    const d = datum(r[sp.d]); if (!d) return;
    let b; if (sp.aus >= 0) { const x = betrag(r[sp.aus]), y = betrag(r[sp.ein]); if (isNaN(x) && isNaN(y)) return; b = (isNaN(y) ? 0 : Math.abs(y)) - (isNaN(x) ? 0 : Math.abs(x)); } else b = betrag(r[sp.a]);
    if (isNaN(b)) return; if (umkehren) b = -b; b = Math.round(b * 100) / 100; if (!b) return;
    /* Lange Ziffernfolgen (Konto- und Kartennummern, IBAN) werden gar nicht erst gespeichert. */
    const t = [...new Set(sp.t.map((i) => (r[i] || "").replace(/\s+/g, " ").trim()).filter(Boolean))].join(", ").replace(/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,8}(?: ?[A-Z0-9]{1,3})?\b/g, "").replace(/[\dxX*][\dxX* .-]{8,}[\dxX*]/g, "").replace(/\s+/g, " ").replace(/^[ ,;]+|[ ,;]+$/g, "").slice(0, 90) || "Ohne Text";
    const s = d + "|" + b + "|" + falten(t), n = zaehler[s] = (zaehler[s] || 0) + 1;
    L.push({ i: "t" + streu(s + "|" + n), d, b, t });
  });
  return L;
}
/* Kreditkarten zeigen Ausgaben oft als positive Zahlen. Erkennt das an der Mehrheit der Beträge. */
export function istKreditkarte(Z, sp) {
  if (sp.aus >= 0 || sp.a < 0) return false;
  const v = Z.slice(sp.hi + 1).filter((r) => datum(r[sp.d])).map((r) => betrag(r[sp.a])).filter((x) => !isNaN(x) && x);
  return v.length > 0 && v.filter((x) => x > 0).length / v.length > .6 && !Z.slice(sp.hi + 1).some((r) => sp.t.some((i) => LOHN.test(falten(r[i] || ""))));
}
export function entziffern(puffer) { try { return new TextDecoder("utf-8", { fatal: true }).decode(puffer); } catch (e) { return new TextDecoder("windows-1252").decode(puffer); } }
