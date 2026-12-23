/* SCHUTZ: läuft als Erstes. Skripte und Hintergrundprogramme dürfen nur von der eigenen Adresse kommen,
   und HTML aus Text zu erzeugen ist ganz gesperrt (Trusted Types). */
const eigen = (u) => { const x = new URL(u, document.baseURI); if (x.origin !== location.origin) throw new TypeError("Fremde Adresse gesperrt"); return u; };
if (window.trustedTypes) trustedTypes.createPolicy("default", { createScriptURL: eigen });
/* Hintergrundprogramme (Texterkennung, PDF) starten so, dass für sie dieselben Netzregeln gelten wie für die App.
   Selbst eine präparierte PDF-Datei kann damit keine Daten an fremde Adressen schicken. */
export function arbeiter(datei, modul) {
  const url = new URL(datei, import.meta.url).href, regel = "if(self.trustedTypes)trustedTypes.createPolicy('default',{createScriptURL:(u)=>{if(new URL(u,'" + url + "').origin!=='" + location.origin + "')throw new TypeError('gesperrt');return u}});";
  return URL.createObjectURL(new Blob([(modul ? "import " + JSON.stringify(url) + ";" : "") + regel + (modul ? "" : "importScripts(" + JSON.stringify(url) + ");")], { type: "text/javascript" }));
}
