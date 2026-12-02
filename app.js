/* ============================================================
   FUNKTIONEN: Hier änderst du, was die App kann.
   Deine Daten liegen in Firestore unter users/<deine-id>/planner/main.
   ============================================================ */
const MN=["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];
const SAV=["Vorsorge","Anlagen"];
const CC={Wohnen:"#3b82f6",Krankenkasse:"#06b6d4",Versicherungen:"#0ea5e9",Auto:"#f97316",Abos:"#a855f7",Lebensmittel:"#22c55e",Restaurant:"#eab308",Freizeit:"#ec4899",Kleider:"#f43f5e",Möbel:"#d97706",Mitgliedschaften:"#84cc16",Ferien:"#14b8a6",Vorsorge:"#6366f1",Anlagen:"#8b5cf6",Sonstiges:"#94a3b8"};
const VAR=["Lebensmittel","Restaurant","Freizeit","Kleider","Möbel","Ferien","Sonstiges"],VARSUB={Auto:["Tanken","Service / Reparatur"]};
const PC=["#3b82f6","#8b5cf6","#10b981","#f59e0b","#ec4899","#06b6d4","#ef4444"];
const AB=[["AHV / IV / EO","Alter, Invalidität, Erwerbsersatz"],["ALV","Arbeitslosenversicherung, bis CHF 148’200"],["Pensionskasse (BVG)","je nach Alter und Vorsorgeplan"],["NBU","Nichtberufsunfall-Versicherung"],["Krankentaggeld (KTG)","oft hälftig vom Arbeitgeber getragen"],["Quellensteuer","nur ohne Niederlassungsbewilligung C"]];
const T0=new Date();
const mk0=()=>({cur:"CHF",cash:10000,cashR:.5,yrs:10,lead:3,paid:{},cr:{},ih:[],pf:null,pfh:[],extra:[],km:0,goals:[],ist:{},istIn:{},rules:{},hist:{},carStash:[],exp:[],oi:[],cl:{},past:[],started:0,start:T0.getFullYear()+"-"+String(T0.getMonth()+1).padStart(2,"0"),car:{price:0,year:0,age:0,off:0,mode:"run"},
inc:{mode:"y",gross:96000,net:0,th:false,day:25,tax:12},
ab:[{on:1,p:5.3},{on:1,p:1.1},{on:1,p:6},{on:1,p:1},{on:1,p:.5},{on:0,p:0}],
items:[
{name:"Miete",cat:"Wohnen",amt:1800,freq:"m",day:1,mon:1},
{name:"Krankenkasse",cat:"Krankenkasse",amt:380,freq:"m",day:26,mon:1},
{name:"Risikolebensversicherung",cat:"Versicherungen",sub:"Risikolebensversicherung",amt:35,freq:"m",day:0,mon:1},
{name:"Rechtsschutz",cat:"Versicherungen",sub:"Rechtsschutz",amt:280,freq:"y",day:0,mon:1},
{name:"3a-Säule",cat:"Vorsorge",amt:588,freq:"m",day:27,mon:1,bal:18000,rate:2.5},
{name:"3b-Säule",cat:"Vorsorge",amt:200,freq:"m",day:27,mon:1,bal:8000,rate:1.5},
{name:"ETF-Sparplan",cat:"Anlagen",amt:300,freq:"m",day:28,mon:1,bal:12000,rate:5.5},
{name:"Benzin / Tanken",cat:"Auto",amt:150,freq:"m",day:15,mon:1},
{name:"Autoversicherung",cat:"Auto",amt:1200,freq:"y",day:15,mon:3},
{name:"Autosteuern",cat:"Auto",amt:400,freq:"y",day:10,mon:6},
{name:"Netflix",cat:"Abos",amt:17.9,freq:"m",day:8,mon:1},
{name:"Deezer",cat:"Abos",amt:12.9,freq:"m",day:12,mon:1},
{name:"Swisscom Handyabo",cat:"Abos",amt:49,freq:"m",day:5,mon:1},
{name:"Lebensmittel",cat:"Lebensmittel",amt:600,freq:"m",day:1,mon:1},
{name:"Restaurant",cat:"Restaurant",amt:200,freq:"m",day:1,mon:1},
{name:"Freizeit",cat:"Freizeit",amt:200,freq:"m",day:1,mon:1},
{name:"Kleider",cat:"Kleider",amt:100,freq:"m",day:0,mon:1},
{name:"Möbel und Haushalt",cat:"Möbel",amt:50,freq:"m",day:0,mon:1},
{name:"Ferien",cat:"Ferien",amt:3000,freq:"y",day:1,mon:7}]});
const defTrk=x=>{if(VAR.includes(x.cat))return 1;if(x.cat=="Auto")return(/Tanken|Service/.test(x.sub||"")||/benzin|tank|diesel|service|reparatur|garage|pneu/i.test(x.name))?1:0;return 0};
const mk=()=>{const d=mk0();d.items.forEach((x,i)=>{x.id="i"+i;x.trk=defTrk(x);x.pv=x.freq=="y"?"y":"m";x.carry=0});return d};
let D=mk();
const U={tab:"home",ws:"ov",bs:"exp",bv:"m",by:T0.getFullYear(),im:T0.getFullYear()+"-"+String(T0.getMonth()+1).padStart(2,"0"),ae:0,ab:0,ep:null,ge:null,ga:0,wf:0,pc:null,pi:null,msg:"",ed:null,cm:T0.getMonth(),cy:T0.getFullYear()};
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const F=n=>new Intl.NumberFormat("de-CH",{style:"currency",currency:D.cur,maximumFractionDigits:0}).format(n);
const Fd=n=>new Intl.NumberFormat("de-CH",{style:"currency",currency:D.cur,minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2}).format(n);
function fix(){
 D.items.forEach((x,i)=>{if(!x.id)x.id="i"+i;if(x.trk===undefined)x.trk=defTrk(x);if(!x.pv)x.pv=x.freq=="y"?"y":"m";if(x.carry===undefined)x.carry=0});
 D.items.forEach(x=>{if(x.cat=="Vorsorge"&&x.name=="Säule 3a")x.name="3a-Säule";if(x.cat=="Vorsorge"&&x.name=="Säule 3b")x.name="3b-Säule"});
 D.extra=D.extra||[];D.extra.forEach((x,i)=>{if(!x.id)x.id="e"+i});D.goals=D.goals||[];D.goals.forEach((x,i)=>{if(!x.id)x.id="g"+i});
 D.km=D.km||0;D.paid=D.paid||{};D.ist=D.ist||{};D.istIn=D.istIn||{};D.rules=D.rules||{};D.hist=D.hist||{};D.carStash=D.carStash||[];
 D.car=Object.assign({price:0,year:0,age:0,off:0},D.car||{});if(!D.car.mode)D.car.mode=D.car.price>0?"full":"run";
 D.cr=D.cr||{};D.ih=D.ih||[];D.pf=D.pf||null;D.pfh=D.pfh||[];D.exp=D.exp||[];D.oi=D.oi||[];D.cl=D.cl||{};D.past=D.past||[];D.started=D.started?1:0;if(!D.start)D.start=curK();
 Object.keys(D.ist).forEach(m=>{Object.keys(D.ist[m]||{}).forEach(cat=>{const a=+D.ist[m][cat];if(a>0&&CC[cat]){const it=D.items.find(x=>x.cat==cat&&x.trk);D.exp.push({id:"m"+m+cat,d:m+"-15",cat,item:it?it.id:"",amt:a,note:"Monatssumme (übernommen)",once:0,ded:1})}})});D.ist={}}
function bn(m){$("bn").textContent=m;$("bn").className=m?"bn":"hide"}
let uid=null,unsub=null,tm=null,ready=false;
const ref=()=>db.collection("users").doc(uid).collection("planner").doc("main");
function sv(){if(!uid||!ready)return;clearTimeout(tm);tm=setTimeout(()=>ref().set(JSON.parse(JSON.stringify(D))).then(()=>bn("")).catch(e=>bn("Speichern fehlgeschlagen: "+e.message)),500)}

function calc(){
 const i=D.inc,f=i.mode=="m"?(i.th?13:12):1,gross=i.gross*f,ded=D.ab.reduce((s,a)=>s+(a.on?a.p:0),0),net=i.net>0?i.net*f:gross*(1-ded/100);
 let xm=0,xt=0;D.extra.forEach(x=>{const m=x.freq=="y"?x.amt/12:x.amt;xm+=m;if(x.tax)xt+=m});
 const netM=net/12+xm,taxY=(net+xt*12)*i.tax/100,taxM=taxY/12,by={};let exp=0,sav=0;
 D.items.forEach(x=>{const m=x.freq=="y"?x.amt/12:x.amt;if(SAV.includes(x.cat))sav+=m;else exp+=m;by[x.cat]=(by[x.cat]||0)+m});
 return{gross,net,ded,xm,netM,taxY,taxM,by,exp,sav,free:netM-taxM-exp-sav}}
function bar(P){const t=P.reduce((s,p)=>s+Math.max(p[1],0),0)||1;
 return'<div class="stk">'+P.map(p=>'<i style="flex:'+Math.max(p[1],0)/t+';background:'+p[2]+'"></i>').join("")+'</div>'}
function donut(by,keys,total){
 const r=40,C=2*Math.PI*r;let o=0,s='<svg viewBox="0 0 120 120" class="dn"><g transform="rotate(-90 60 60)" fill="none" stroke-width="20">';
 keys.forEach(k=>{const l=by[k]/total*C;s+='<circle cx="60" cy="60" r="'+r+'" stroke="'+CC[k]+'" stroke-dasharray="'+Math.max(l-1.5,0)+' '+(C-Math.max(l-1.5,0))+'" stroke-dashoffset="'+(-o)+'"/>';o+=l});
 return s+'</g><text x="60" y="57" class="t1">pro Monat</text><text x="60" y="69" class="t2">'+F(total)+'</text></svg>'}
function area(S){
 const W=320,H=150,n=S[0].length-1,cum=[];
 S.forEach((o,k)=>cum.push(o.map((p,t)=>Math.max(p[0],0)+(k?cum[k-1][t]:0))));
 const mx=Math.max(...cum[cum.length-1],1),X=t=>(t/n*W).toFixed(1),Y=v=>(H-v/mx*H).toFixed(1);
 let s='<svg viewBox="0 0 320 154" style="width:100%;display:block;border-radius:10px">';
 for(let k=cum.length-1;k>=0;k--)s+='<polygon points="0,'+H+' '+cum[k].map((v,t)=>X(t)+","+Y(v)).join(" ")+' '+W+','+H+'" fill="'+PC[k%PC.length]+'" opacity=".92"/>';
 return s+'</svg>'}

function due(y,m){
 const L=[];
 D.items.forEach(x=>{if(x.day>0&&!x.trk&&(x.freq=="m"||+x.mon==m+1))L.push({id:x.id,n:x.name,d:x.day,v:x.amt})});
 L.forEach(l=>{l.key=y+"-"+m+":"+l.id;l.ok=!!D.paid[l.key]});
 return L.sort((a,b)=>a.d-b.d)}
function st(l,y,m){
 if(l.ok)return["erledigt","ok"];
 const t=new Date(),cur=y*12+m,now=t.getFullYear()*12+t.getMonth();
 if(cur<now||(cur==now&&l.d<t.getDate()))return[l.inc?"ausstehend":"überfällig","late"];
 if(cur==now){const k=l.d-t.getDate();if(k==0)return["heute fällig","now"];if(k<=D.lead)return["in "+k+" Tg.","soon"]}
 return["offen",""]}
function tg(k){D.paid[k]=!D.paid[k];sv();R()}
function mv(n){U.cm+=n;if(U.cm<0){U.cm=11;U.cy--}if(U.cm>11){U.cm=0;U.cy++}R()}

function tInc(){
 const i=D.inc,v=(k,l)=>'<label>'+l+'</label><input type="number" inputmode="decimal" value="'+(i[k]||"")+'" oninput="si(\''+k+'\',+this.value)">';
 return'<div class="card"><h2>Lohn</h2><p class="s">Trag Brutto, Netto oder beides ein. Lässt du das Netto leer, wird es aus den Abzügen unten geschätzt.</p><label>Eingabe als</label><select onchange="si(\'mode\',this.value);R()"><option value="y"'+(i.mode=="y"?" selected":"")+'>Jahreslohn</option><option value="m"'+(i.mode=="m"?" selected":"")+'>Monatslohn</option></select><div class="cr"><div>'+v("gross","Brutto")+'</div><div>'+v("net","Netto (optional)")+'</div></div>'+(i.mode=="m"?'<label class="ck"><input type="checkbox" '+(i.th?"checked":"")+' onchange="si(\'th\',this.checked)"> 13. Monatslohn</label>':"")+'<div class="cr"><div>'+v("tax","Steuersatz % vom Netto")+'</div><div>'+v("day","Lohn kommt am (Tag)")+'</div></div></div>'
 +'<div class="card"><h2>Abzüge vom Bruttolohn</h2><p class="s">Anteil der Arbeitnehmenden. Richtwerte, bitte mit deiner Lohnabrechnung abgleichen.</p>'+AB.map((a,k)=>'<div class="rw"><input type="checkbox" '+(D.ab[k].on?"checked":"")+' onchange="sa('+k+',\'on\',this.checked?1:0)"><div>'+a[0]+'<small>'+a[1]+'</small></div><input type="number" step="0.1" inputmode="decimal" value="'+D.ab[k].p+'" oninput="sa('+k+',\'p\',+this.value)"><span class="u">%</span></div>').join("")+'</div>'+xcard()+oicard()+'<div class="card" id="ires"></div>'}
function oicard(){
 const L=D.oi.slice().sort((a,b)=>b.d.localeCompare(a.d)).slice(0,12);
 return'<div class="card"><h2>Einmalige Einnahmen</h2><p class="s">Bonus, Rückerstattung oder Geschenk. Tippe auf einen Eintrag, um ihn zu ändern.</p>'+L.map(e=>'<div class="rw ed" onclick="openInc(\''+e.id+'\')"><div>'+esc(e.note||"Einmalige Einnahme")+'<small>'+e.d.slice(8)+"."+e.d.slice(5,7)+"."+e.d.slice(0,4)+'</small></div><b class="pos">+'+Fd(e.amt)+'</b><span class="chev">›</span></div>').join("")+'<button class="btn" onclick="openInc()">+ Einmalige Einnahme</button></div>'}
function si(k,v){D.inc[k]=v;sv();if($("ires"))ires()}
function sa(i,k,v){D.ab[i][k]=v;sv();ires()}
function ires(){
 const c=calc(),i=D.inc,own=i.net>0,rows=[["Brutto pro Jahr",i.gross>0?F(c.gross):"–"]];
 if(c.gross>0)AB.forEach((a,k)=>{if(D.ab[k].on&&D.ab[k].p>0)rows.push(["− "+a[0]+" ("+D.ab[k].p+" %)",F(c.gross*D.ab[k].p/100)])});
 rows.push(["Lohn netto pro Jahr"+(own?" (deine Eingabe)":" (geschätzt)"),F(c.net)]);
 if(c.xm>0)rows.push(["Weitere Einkommen pro Monat",F(c.xm)]);
 rows.push(["Einkommen netto pro Monat",F(c.netM)],["Steuern pro Jahr (geschätzt)",F(c.taxY)],["Nach Steuern pro Monat",F(c.netM-c.taxM)]);
 if(i.day>0&&c.net>0)rows.push(["Nächster Lohn",dl(nxt(i.day,"m"))]);
 $("ires").innerHTML='<h2>Ergebnis</h2>'+rows.map(r=>'<div class="lg"><span>'+r[0]+'</span><b>'+r[1]+'</b></div>').join("")+(own?'<p class="s" style="margin:8px 0 0">Mit eingetragenem Netto dienen die Abzüge nur zur Anzeige.</p>':'')}
function ui(i,v){D.items[i].amt=v;sv();R()}
function di(i){D.items.splice(i,1);sv();R()}

function tChk(){
 const L=due(U.cy,U.cm),n=L.filter(l=>l.ok).length;
 return'<div class="card"><div class="mn"><button onclick="mv(-1)" aria-label="Voriger Monat">‹</button><h2>'+MN[U.cm]+' '+U.cy+'</h2><button onclick="mv(1)" aria-label="Nächster Monat">›</button></div>'+(L.length?'<p class="s" style="text-align:center">'+n+' von '+L.length+' erledigt</p><div class="pg"><i style="width:'+n/L.length*100+'%"></i></div>'+L.map(l=>{const s=st(l,U.cy,U.cm);return'<div class="rw'+(l.ok?" done":"")+'"><button class="o'+(l.ok?" on":"")+'" onclick="tg(\''+l.key+'\')" aria-label="Erledigt">'+(l.ok?"✓":"")+'</button><div>'+esc(l.n)+'<small>am '+l.d+'. '+MN[U.cm]+'</small></div><div class="r"><b>−'+Fd(l.v)+'</b><span class="tg '+s[1]+'">'+s[0]+'</span></div><button class="x" onclick="calOne(\''+l.id+'\')" aria-label="Im Kalender speichern">'+ICAL+'</button></div>'}).join(""):'<p class="s" style="text-align:center">In diesem Monat gibt es keine Zahlungen mit Zahltag.</p>')+'</div><div class="card"><h2>Erinnerung</h2><p class="s">Hier erscheinen nur Zahlungen mit Zahltag. Bei Lastschrift oder Dauerauftrag lässt du den Zahltag leer, dann musst du nichts abhaken. Ab wie vielen Tagen vor der Fälligkeit soll eine Zahlung als „bald fällig“ erscheinen?</p><select onchange="D.lead=+this.value;sv();R()">'+[1,2,3,5,7].map(d=>'<option value="'+d+'"'+(D.lead==d?" selected":"")+'>'+d+' Tage vorher</option>').join("")+'</select></div>'+calCard()}
function sw(i,k,v){if(i<0)D[k]=v;else D.items[i][k]=v;sv();wc()}
/* ===== Neu: Countdown, weitere Einkommen, Tipps, Darstellung ===== */
const yl=n=>n==1?"einem Jahr":n+" Jahren";
function nxt(day,freq,mon){
 const t=new Date(),y=t.getFullYear(),m=t.getMonth(),td=new Date(y,m,t.getDate());
 const cl=(yy,mm)=>new Date(yy,mm,Math.min(day,new Date(yy,mm+1,0).getDate()));
 let d=freq=="y"?cl(y,mon-1):cl(y,m);
 if(d<td)d=freq=="y"?cl(y+1,mon-1):cl(y,m+1);
 return Math.round((d-td)/864e5)}
const dl=n=>n==0?"heute":n==1?"morgen":"in "+n+" Tagen";
function incs(){
 const c=calc(),L=[];
 if(D.inc.day>0&&c.net>0)L.push({n:"Lohn",day:D.inc.day,d:nxt(D.inc.day,"m"),v:c.net/12});
 D.extra.forEach(x=>{if(x.day>0)L.push({n:x.name,day:x.day,d:nxt(x.day,x.freq,x.mon),v:x.amt})});
 return L.sort((a,b)=>a.d-b.d)}
function spark(S){
 const n=S[0].length-1,v=[];
 for(let i=0;i<=24;i++){const t=Math.round(i/24*n);v.push(S.reduce((s,o)=>s+o[t][0],0))}
 const mx=Math.max(...v,1),mn=Math.min(...v,0),p=v.map((y,i)=>(i/24*300).toFixed(1)+","+(60-(y-mn)/(mx-mn||1)*60).toFixed(1)).join(" ");
 return'<svg class="sp" viewBox="0 0 300 60" preserveAspectRatio="none"><polygon points="0,60 '+p+' 300,60" fill="rgba(255,255,255,.13)"/><polyline points="'+p+'" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>'}

function xcard(){
 return'<div class="card"><h2>Weitere Einkommen</h2><p class="s">Zum Beispiel Nebenjob, Mieteinnahmen oder Zulagen. Betrag netto, der Tag ist optional und zeigt dir den Countdown bis zur nächsten Zahlung.</p>'+D.extra.map((x,i)=>'<div class="rw"><div>'+esc(x.name)+'<small>'+(x.freq=="y"?"jährlich"+(x.day>0?" im "+MN[x.mon-1]:""):"monatlich")+(x.day>0?", "+dl(nxt(x.day,x.freq,x.mon)):"")+(x.tax?", steuerpflichtig":"")+'</small></div><input type="number" inputmode="decimal" value="'+x.amt+'" onchange="ux('+i+',+this.value)"><button class="x" onclick="dx('+i+')" aria-label="Löschen">✕</button></div>').join("")+'<label>Bezeichnung</label><input id="xn" placeholder="z. B. Nebenjob"><div class="cr"><div><label>Betrag (netto)</label><input id="xa" type="number" inputmode="decimal"></div><div><label>Rhythmus</label><select id="xf" onchange="$(\'xm\').parentNode.style.display=this.value==\'y\'?\'\':\'none\'"><option value="m">monatlich</option><option value="y">jährlich</option></select></div><div><label>Tag (optional)</label><input id="xd" type="number" min="1" max="31" inputmode="numeric"></div><div style="display:none"><label>Monat</label><select id="xm">'+MN.map((m,i)=>'<option value="'+(i+1)+'">'+m+'</option>').join("")+'</select></div></div><label class="ck"><input id="xt" type="checkbox" checked> steuerpflichtig</label><button class="btn" onclick="ax()">Einkommen hinzufügen</button></div>'}
function ax(){const n=$("xn").value.trim(),a=+$("xa").value;if(!n||!(a>0))return;D.extra.push({id:"e"+Date.now(),name:n,amt:a,freq:$("xf").value,day:+$("xd").value||0,mon:+$("xm").value,tax:$("xt").checked});sv();R()}
function ux(i,v){D.extra[i].amt=v;sv();R()}
function dx(i){D.extra.splice(i,1);sv();R()}

function te(id){U.ed=U.ed==id?null:id;R()}
function tipsList(){
 const c=calc(),T=[],g=c.gross>0?c.gross/12:c.netM,pc=(v,b)=>b>0?Math.round(v/b*100):0,mo=x=>x.freq=="y"?x.amt/12:x.amt,sm=(cat,sb)=>D.items.filter(x=>x.cat==cat&&(!sb||subOf(x)==sb)).reduce((s,x)=>s+mo(x),0);
 const W=c.by.Wohnen||0,wp=pc(W,g);
 if(W>0)T.push([wp>33?"warn":wp>25?"info":"good","Wohnen: "+wp+" % vom Bruttolohn",wp>33?"Die Drittelregel empfiehlt höchstens etwa "+F(g/3)+" pro Monat für Wohnkosten. Du liegst darüber, das schränkt dein Sparen ein.":wp>25?"Im oberen Bereich der üblichen Faustregel von etwa einem Drittel des Bruttolohns (bis "+F(g/3)+").":"Unter einem Viertel deines Bruttolohns, das ist komfortabel.",wp+" %"]);
 const A=c.by.Auto||0,cp=pc(A,c.netM),km=D.km||0,cc=carCalc(),nc0=T.length;
 if(A>0){
  if(cc&&cc.P>0&&D.car.mode=="full"){const x=cc.cost(cc.n0),y=cc.cost(Math.max(cc.n0,10)),pot=Math.max((x-.74)*km,0);
   T.push([x>.9?"warn":x>.74?"info":"good","Auto: wirklich "+Math.round(x*100)+" Rp. pro Kilometer","Mit Betriebskosten ("+F(A*12)+" pro Jahr) und Abschreibung (rund "+F(cc.dep)+" pro Jahr) kostet dich jeder Kilometer so viel. Der TCS rechnet beim Musterauto 2026 mit rund 74 Rp. pro km bei 15’000 km."+(pot>0?" Gegenüber diesem Wert wären etwa "+F(pot)+" pro Jahr drin (grobe Schätzung).":"")+(cc.n0<10?" Behältst du das Auto "+Math.max(cc.n0,10)+" Jahre, sinkt der Wert auf etwa "+Math.round(y*100)+" Rp. pro km, weil der Wertverlust pro Jahr mit der Zeit kleiner wird.":" Die Abschreibung ist weitgehend durch, jetzt zählen vor allem Betrieb und Reparaturen."),pot>0?F(pot)+" / J.":Math.round(x*100)+" Rp."])}
  else if(km>0&&D.car.mode!="off"){const pk=A*12/km;
   T.push([pk>.9||cp>15?"warn":pk>.74||cp>10?"info":"good","Auto: "+Math.round(pk*100)+" Rp. pro Kilometer (ohne Abschreibung)","Du zahlst "+F(A*12)+" pro Jahr für "+km.toLocaleString("de-CH")+" km ("+cp+" % vom Netto). Der TCS rechnet beim Musterauto 2026 mit rund 74 Rp. pro km inklusive Abschreibung. Trag unter Tipps die Anschaffungskosten ein, dann rechne ich genauer."+(km<10000&&A*12>5000?" Bei wenig Fahrleistung lohnt sich ein Vergleich mit Car-Sharing und ÖV.":""),Math.round(pk*100)+" Rp."])}
  else T.push([cp>15?"warn":cp>10?"info":"good","Auto: "+cp+" % vom Nettoeinkommen","Du zahlst "+F(A*12)+" pro Jahr."+(D.car.mode=="off"?"":" Trag bei Tipps die gefahrenen Kilometer pro Jahr ein, dann schätze ich die Kosten pro Kilometer."),cp+" %"])}
 T.slice(nc0).forEach(t=>t[4]="car");
 const H=sm("Abos","Handy");
 if(H>0)T.push([H>=40?"warn":H>=25?"info":"good","Handyabo: "+F(H)+" pro Monat",H>25?"Unlimitierte Schweizer Handyabos gibt es bei günstigen Anbietern schon ab etwa CHF 13 bis 25 pro Monat (Stand Juli 2026). Bestandskunden zahlen oft mehr als Neukunden. Bei einem Wechsel sparst du rund "+F((H-25)*12)+" pro Jahr.":"Dein Handyabo liegt bereits im günstigen Bereich.",H>25?F((H-25)*12)+" / J.":F(H)+" / Mt."]);
 const ab=D.items.filter(x=>x.cat=="Abos"&&subOf(x)!="Handy"),B=ab.reduce((s,x)=>s+mo(x),0);
 if(ab.length>1&&B>0)T.push(["info",ab.length+" Abos kosten "+F(B*12)+" pro Jahr","Prüfe, ob du alle noch nutzt. Jedes gekündigte Abo spart Geld, ohne dass du viel merkst.",F(B)+" / Mt."]);
 const Fi=sm("Mitgliedschaften","Fitness");
 if(Fi>0)T.push([Fi>=60?"info":"good","Fitness: "+F(Fi)+" pro Monat",Fi>=60?"Rechne aus, was dich ein Besuch kostet ("+F(Fi*12)+" pro Jahr). Wer seltener als zweimal pro Woche geht, fährt mit Zehnerkarten oder einem günstigeren Angebot oft besser.":"Im üblichen Rahmen. Prüfe trotzdem, ob du das Angebot regelmässig nutzt.",F(Fi)+" / Mt."]);
 const Rs=c.by.Restaurant||0,Lm=c.by.Lebensmittel||0;
 if(Rs>=100&&Rs>.4*Lm)T.push(["info","Auswärts essen: "+F(Rs)+" pro Monat","Das sind "+pc(Rs,Lm)+" % deines Lebensmittelbudgets. Halbierst du es, sparst du etwa "+F(Rs/2*12)+" pro Jahr.",F(Rs)]);
 const K=c.by.Krankenkasse||0;
 if(K>0){const m=T0.getMonth(),dd=new Date(T0.getFullYear(),10,30)-new Date(T0.getFullYear(),m,T0.getDate()),w=m>=9&&m<=10&&dd>=0;
  T.push([w?"warn":"info","Krankenkasse: Prämien vergleichen",(w?"Für einen Wechsel der Grundversicherung per 1. Januar muss die Kündigung bis zum 30. November bei der Kasse eintreffen (noch "+Math.round(dd/864e5)+" Tage). ":"")+"Du zahlst "+F(K*12)+" pro Jahr. Ein Vergleich von Prämie, Franchise und Modell lohnt sich jedes Jahr.",F(K)+" / Mt."])}
 const V=c.by.Versicherungen||0;
 if(V>0)T.push(["info","Versicherungen: "+F(V*12)+" pro Jahr","Prüfe alle paar Jahre, ob Deckung und Prämie noch passen. Rechtsschutz, Haftpflicht und Risikolebensversicherung lassen sich gut vergleichen. Eine Risikolebensversicherung ist vor allem bei Familie oder Hypothek ein Thema.",F(V)+" / Mt."]);
 const p3=D.items.filter(x=>/3a/i.test(x.name)).reduce((s,x)=>s+(x.freq=="y"?x.amt:x.amt*12),0),mx=D.ab[2].on?7258:Math.min(c.net*.2,36288),left=Math.max(mx-p3,0),s3=left*D.inc.tax/100;
 if(c.net>0){
  if(p3<=0)T.push(["warn","Säule 3a: Steuern sparen",(c.gross>=80000?"Bei deinem Einkommen lohnt sich die Säule 3a besonders. ":"")+"Du zahlst nichts in die Säule 3a ein. Mit dem Maximalbetrag von "+F(mx)+" pro Jahr sparst du bei deinem Steuersatz rund "+F(s3)+" Steuern, oft mehr, weil der Grenzsteuersatz höher liegt. Das Geld muss bis zum 31. Dezember auf dem 3a-Konto sein.",F(s3)]);
  else if(left>0)T.push(["info","Säule 3a: noch "+F(left)+" möglich","Du zahlst "+F(p3)+" von höchstens "+F(mx)+" pro Jahr ein. Mit dem Rest sparst du rund "+F(s3)+" Steuern. Einzahlen bis 31. Dezember.",F(s3)]);
  else T.push(["good","Säule 3a: Maximum ausgeschöpft","Du zahlst den Höchstbetrag von "+F(mx)+" pro Jahr ein, das senkt deine Steuern."])}
 const q=c.netM>0?Math.round((c.free+c.sav)/c.netM*100):0;
 if(c.netM>0)T.push([c.free<0||q<10?"warn":q<20?"info":"good","Sparquote: "+q+" %",c.free<0?"Deine Ausgaben übersteigen das Einkommen. Prüfe zuerst die grössten Posten.":q<20?"Als Richtwert gelten rund 20 % des Einkommens fürs Sparen und Investieren. Dir fehlen etwa "+F(c.netM*.2-(c.free+c.sav))+" pro Monat bis dahin.":"Du erreichst den Richtwert von 20 %. Gut gemacht.",q+" %"]);
 if(c.exp>0&&D.cash<3*c.exp)T.push(["info","Notgroschen aufbauen","Ein Richtwert sind drei bis sechs Monatsausgaben auf dem Konto, bei dir "+F(3*c.exp)+" bis "+F(6*c.exp)+". Eingetragen sind "+F(D.cash)+" bei Konto / Cash.",F(D.cash)]);
 const gt=D.goals.reduce((s,x)=>{const r=gc(x);return s+(r.left>0?(r.r>0?r.r:(r.req||0)):0)},0);
 if(gt>0&&gt>Math.max(c.free,0))T.push(["warn","Sparziele: "+F(gt)+" pro Monat nötig","Frei zum Sparen sind aktuell "+F(Math.max(c.free,0))+" pro Monat. Passe Ziele, Dauer oder Ausgaben an.",F(gt)]);
 const o={warn:0,info:1,good:2};return T.sort((a,b)=>o[a[0]]-o[b[0]])}
const tipHtml=t=>'<div class="tp '+t[0]+'"><div><b>'+t[1]+'</b><small>'+t[2]+'</small></div>'+(t[3]?'<span class="chip">'+t[3]+'</span>':'')+'</div>';
function carBox(){
 if(!carOn())return'<div class="card"><h2>Auto</h2><p class="s">Auto-Kosten und Auto-Tipps sind ausgeschaltet.</p><button class="btn ghost" onclick="setCar(1)">Auto wieder einschalten</button></div>';
 const k=D.car,m=k.mode,cc=carCalc(),A=calc().by.Auto||0,tp=tipsList().find(t=>t[4]=="car");
 const chip=(v,l)=>'<button class="'+(m==v?"on":"")+'" onclick="D.car.mode=\''+v+'\';sv();R()">'+l+'</button>';
 const fld=(l,v,set,ph)=>'<div><label>'+l+'</label><input type="number" inputmode="numeric" value="'+(v||"")+'" placeholder="'+ph+'" onchange="'+set+';sv();R()"></div>';
 let h='<div class="card"><div class="mn"><h2>Auto</h2><button class="lk" style="width:auto;margin:0" onclick="setCar(0)">Ich habe kein Auto</button></div><div class="chips"><button class="'+(m=="run"?"on":"")+'" onclick="D.car.mode=\'run\';sv();R()">Nur Betrieb</button>'+chip("full","Wahre Kosten")+chip("off","Aus")+'</div>';
 if(m!="off")h+='<div class="cr" style="margin-top:4px">'+fld("km pro Jahr",D.km,"D.km=+this.value","z. B. 12000")+(m=="full"?fld("Kaufpreis",k.price,"D.car.price=+this.value","z. B. 25000")+fld("Kaufjahr",k.year,"D.car.year=+this.value","z. B. 2022")+fld("Alter beim Kauf (Jahre)",k.age,"D.car.age=+this.value","0 = neu"):"")+'</div>';
 if(!(A>0))h+='<p class="s" style="margin:10px 0 0">Trag bei Ausgaben die Auto-Kosten ein (Tanken, Versicherung, Steuern), dann rechne ich mit.</p>';
 else if(tp)h+=tipHtml(tp);
 if(m=="full"&&cc&&cc.P>0){const x=n=>Math.round(cc.cost(n)*100),cell=(n,t)=>'<div><b>'+x(n)+' Rp.</b><span class="u" style="display:block;margin:0">'+t+'</span></div>';
  h+='<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center;margin-top:10px">'+cell(1,"nach 1 J.")+cell(5,"nach 5 J.")+cell(10,"nach 10 J.")+cell(15,"nach 15 J.")+'</div>'+carChart(cc)+'<p class="s" style="margin:6px 0 0">Heute (Jahr '+cc.n0+'): Wertverlust rund '+F(cc.dep)+' pro Jahr, Restwert etwa '+F(cc.rest)+'. Richtwert: Der Wertverlust ist am Anfang am höchsten (rund 11 % pro Jahr plus 1 % je 10’000 km). Bei Leasing trägst du 0 als Kaufpreis ein.</p>'}
 else if(m=="full"&&A>0)h+='<p class="s" style="margin:10px 0 0">Trag Kaufpreis und Kaufjahr ein, um die wahren Kosten pro Kilometer zu sehen.</p>';
 if(m=="off")h+='<p class="s" style="margin:10px 0 0">Die Kosten pro Kilometer werden nicht berechnet.</p>';
 return h+'</div>'}
function tTip(){
 const T=tipsList().filter(t=>t[4]!="car");
 return carBox()+'<div class="card"><h2>Sparpotenzial und Tipps</h2><p class="s">Auswertung deiner Eingaben mit groben Richtwerten. Das ist keine Steuer- oder Anlageberatung.</p>'+(T.length?T.map(tipHtml).join(""):'<p class="s">Trag zuerst Einkommen und Ausgaben ein, dann erscheinen hier Tipps.</p>')+'</div>'}
let TH="auto";try{TH=localStorage.getItem("fp_theme")||"auto"}catch(e){}
function applyTheme(){const r=document.documentElement;if(TH=="auto")r.removeAttribute("data-theme");else r.setAttribute("data-theme",TH);const b=$("th");if(b){b.textContent={auto:"◐",light:"☀",dark:"☾"}[TH];b.title="Darstellung: "+{auto:"automatisch",light:"hell",dark:"dunkel"}[TH]}}
function cycleTheme(){TH={auto:"light",light:"dark",dark:"auto"}[TH];try{localStorage.setItem("fp_theme",TH)}catch(e){}applyTheme()}
applyTheme();


/* ===== Neu: Unterkategorien, Sparziele, Hauskauf ===== */
const SUBS={Vorsorge:["3a-Säule","3b-Säule","Sonstiges"],Auto:["Tanken","Versicherung","Steuern","Service / Reparatur","Parkplatz / Leasing","Sonstiges"],Abos:["Handy","Internet / TV","Streaming","Musik","Sonstiges"],Mitgliedschaften:["Fitness","Verein","Sonstiges"],Versicherungen:["Risikolebensversicherung","Rechtsschutz","Haftpflicht / Hausrat","Unfall / Invalidität","Sonstiges"]};
const GU={Vorsorge:[[/3a/i,"3a-Säule"],[/3b/i,"3b-Säule"]],Auto:[[/benzin|tank|diesel|laden/i,"Tanken"],[/versicher/i,"Versicherung"],[/steuer/i,"Steuern"],[/service|reparatur|garage|pneu/i,"Service / Reparatur"],[/park|leasing/i,"Parkplatz / Leasing"]],Abos:[[/handy|mobile|natel|swisscom|sunrise|salt|wingo|yallo/i,"Handy"],[/internet|wlan|glasfaser|fiber|\btv\b/i,"Internet / TV"],[/netflix|disney|prime|streaming|sky|teleclub|youtube|dazn/i,"Streaming"],[/spotify|deezer|apple music|musik|tidal/i,"Musik"]],Mitgliedschaften:[[/fitness|gym|yoga|sport|activ/i,"Fitness"],[/verein|club|tcs|sac/i,"Verein"]],Versicherungen:[[/risiko|leben/i,"Risikolebensversicherung"],[/rechts/i,"Rechtsschutz"],[/haftpflicht|hausrat/i,"Haftpflicht / Hausrat"],[/unfall|invalid|erwerbs/i,"Unfall / Invalidität"]]};
function subOf(x){if(x.sub)return x.sub;const g=GU[x.cat];if(g)for(const r of g)if(r[0].test(x.name))return r[1];return SUBS[x.cat]?"Sonstiges":""}
const GT={reise:"Reise",ferien:"Ferien",moebel:"Möbel / Einrichtung",auto:"Auto",anlage:"Investition",haus:"Haus / Wohnung (mit Finanzierung)",sonst:"Sonstiges"};
const hcost=(p,e)=>{const h=Math.max(p-e,0);return h*.05+p*.01+Math.max(h-p*2/3,0)/15};
function fs(){const s=SUBS[$("nc").value];$("nsw").style.display=s?"":"none";$("ns").innerHTML=s?s.map(x=>"<option>"+x+"</option>").join(""):"";if($("nt"))$("nt").checked=VAR.includes($("nc").value)}
function gc(g){
 const hs=g.type=="haus",need=hs?g.target*.2:g.target,left=Math.max(need-(g.have||0),0),r=g.rate||0;
 const mo=r>0?Math.ceil(left/r):0,md=g.date?(+g.date.slice(0,4))*12+(+g.date.slice(5,7))-1-(T0.getFullYear()*12+T0.getMonth()):null;
 return{hs,need,left,r,mo,md,req:md>0?left/md:null,done:new Date(T0.getFullYear(),T0.getMonth()+mo,1)}}
function dur(mo){const y=Math.floor(mo/12),m=mo%12;return(y?y+(y==1?" Jahr":" Jahre"):"")+(y&&m?" und ":"")+(m?m+(m==1?" Monat":" Monate"):"")||"weniger als ein Monat"}
function ag(){const n=$("gn").value.trim(),a=+$("ga").value;if(!n||!(a>0))return;D.goals.push({id:"g"+Date.now(),name:n,type:$("gt").value,target:a,have:0,rate:0,date:$("gm").value||""});sv();R()}
function ug(i,k,v){D.goals[i][k]=v;sv();R()}
function dg(i){if(confirm("Dieses Sparziel löschen?")){D.goals.splice(i,1);sv();R()}}
/* ===== Monate, Budget und Restbudget ===== */
const mkey=(y,m)=>y+"-"+String(m+1).padStart(2,"0");
const curK=()=>{const t=new Date();return mkey(t.getFullYear(),t.getMonth())};
const mAdd=(k,n)=>{const d=new Date(+k.slice(0,4),+k.slice(5)-1+n,1);return mkey(d.getFullYear(),d.getMonth())};
const mDiff=(a,b)=>(+b.slice(0,4)-+a.slice(0,4))*12+(+b.slice(5)-+a.slice(5));
const ML=m=>MN[+m.slice(5)-1]+" "+m.slice(0,4);
const mo=x=>x.freq=="y"?x.amt/12:x.amt;
const sumE=f=>D.exp.filter(f).reduce((s,e)=>s+e.amt,0);
const ded=e=>!e.once||e.ded!==0;
const dot=k=>'<u style="background:'+(CC[k]||"#94a3b8")+'"></u>';
const pgc=(s,b)=>b>0?(s>b?"bad":s>b*.85?"warn":"ok"):"ok";
const pgw=(s,b)=>(b>0?Math.min(100,s/b*100):(s>0?100:0)).toFixed(1);
const carOn=()=>!D.car.off;

function carryIn(x,m){
 let c=0,k=D.start<m?D.start:m;if(mDiff(k,m)>120)k=mAdd(m,-120);
 while(k<m){const s=sumE(e=>e.item==x.id&&e.d.slice(0,7)==k&&ded(e));c=Math.max(0,c+mo(x)-s);k=mAdd(k,1)}
 return c}
function bstat(x,m){
 if(x.pv=="y"||x.freq=="y"){const y=m.slice(0,4),B=mo(x)*12,S=sumE(e=>e.item==x.id&&e.d.slice(0,4)==y&&e.d.slice(0,7)<=m&&ded(e));return{pv:"y",B,S,rest:B-S,carry:0}}
 const c=x.carry?carryIn(x,m):0,B=mo(x)+c,S=sumE(e=>e.item==x.id&&e.d.slice(0,7)==m&&ded(e));return{pv:"m",B,S,rest:B-S,carry:c}}
const trkCats=()=>Object.keys(CC).filter(k=>!SAV.includes(k)&&D.items.some(x=>x.cat==k&&x.trk));
const pk=(id,m)=>m.slice(0,4)+"-"+(+m.slice(5)-1)+":"+id;
const allCats=()=>Object.keys(CC).filter(k=>!SAV.includes(k)&&D.items.some(x=>x.cat==k));
const fixDue=m=>D.items.filter(x=>!SAV.includes(x.cat)&&!x.trk&&(x.freq!="y"||+x.mon==+m.slice(5)));
const yT=x=>x.trk&&x.freq=="y";
const yE=e=>!!e.item&&D.items.some(z=>z.id==e.item&&yT(z));
function gstat(cat,m){
 let B=0,S=0;
 D.items.forEach(x=>{if(x.cat!=cat)return;
  if(yT(x)){if(+x.mon==+m.slice(5)){B+=x.amt;S+=sumE(e=>e.item==x.id&&e.d.slice(0,4)==m.slice(0,4)&&e.d.slice(0,7)<=m&&ded(e))}}
  else if(x.trk)B+=mo(x)+(x.carry&&x.pv!="y"?carryIn(x,m):0);
  else if(x.freq!="y"||+x.mon==+m.slice(5)){B+=x.amt;if(D.paid[pk(x.id,m)])S+=x.amt}});
 S+=sumE(e=>e.cat==cat&&e.d.slice(0,7)==m&&ded(e)&&!yE(e));
 return{B,S,rest:B-S}}
function mtot(m){let B=0,S=0;allCats().forEach(c=>{const g=gstat(c,m);B+=g.B;S+=g.S});return{B,S,rest:B-S}}
function budM(){const c=calc();return c.exp+c.taxM}
function realM(m){
 let s=0;fixDue(m).forEach(x=>{if(D.paid[pk(x.id,m)])s+=x.amt});
 return s+sumE(e=>e.d.slice(0,7)==m)}
function outM(k){
 const c=calc(),tc=trkCats();let fixed=0,tb=0;D.items.forEach(x=>{if(SAV.includes(x.cat))return;if(x.trk)tb+=mo(x);else fixed+=mo(x)});
 const isT=e=>{const it=e.item?D.items.find(z=>z.id==e.item):null;return it?!!it.trk:tc.includes(e.cat)};
 const E=D.exp.filter(e=>e.d.slice(0,7)==k),T=E.filter(isT),te=T.reduce((s,e)=>s+e.amt,0),ex=E.reduce((s,e)=>s+e.amt,0)-te;
 return{out:fixed+ex+(T.length?te:tb)+c.taxM,real:T.length>0}}

/* ===== Hilfen, einmalige Einnahmen ===== */
const DN=["Sonntag","Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag"];
const ymd=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const sgn=n=>(n>=0?"+":"−")+F(Math.abs(n));
const K=n=>{const a=Math.abs(n),s=n<0?"−":"";return s+(a>=1e6?(a/1e6).toFixed(1)+" Mio":a>=1e4?Math.round(a/1e3)+"k":a>=1e3?(a/1e3).toFixed(1)+"k":Math.round(a))};
const oneM=m=>D.oi.filter(e=>e.d.slice(0,7)==m).reduce((s,e)=>s+e.amt,0);
const incM=m=>{const c=calc();return c.netM-c.taxM+oneM(m)};
const ph=(t,s)=>'<div class="ph"><h1>'+t+'</h1>'+(s?'<span>'+s+'</span>':'')+'</div>';

/* ===== Vermögen: Startwert, Einnahmen, Ausgaben und echte Monatsabgleiche ===== */
function wmodel(o){
 o=o||{};const c=calc(),cur=curK(),sav=D.items.filter(x=>SAV.includes(x.cat)),inv={};let cash=D.cash||0;
 sav.forEach(x=>{inv[x.id]=+x.bal||0});
 const cp=()=>Object.assign({},inv),tot=()=>cash+sav.reduce((s,x)=>s+inv[x.id],0);
 const start={c:cash,i:cp()},pts=[{m:D.start,v:tot(),a:{c:cash,i:cp()}}],steps=[],gain={},dpt={};
 sav.forEach(x=>{gain[x.id]=0;dpt[x.id]=0});
 let k=D.start,n=0,anc={m:D.start,i:cp()},dev=0,cdev=0,last=null;
 while(n<240&&(k<cur||(k==cur&&(D.cl[k]||o.inc==k)))){
  const out=outM(k).out,ds=sav.reduce((s,x)=>s+mo(x),0),b0={c:cash,i:cp()};
  cash=cash*(1+(D.cashR||0)/1200)+c.netM+oneM(k)-out-ds;
  sav.forEach(x=>{inv[x.id]=inv[x.id]*(1+(x.rate||0)/1200)+mo(x)});
  const ex={c:cash,i:cp()},exT=tot(),cl=k==o.inc?null:D.cl[k];let real=null;
  if(cl){
   const nm=mDiff(anc.m,mAdd(k,1));real={c:+cl.c||0,i:{}};
   cdev+=real.c-cash;
   sav.forEach(x=>{const r=cl[x.id]!==undefined?+cl[x.id]:inv[x.id];real.i[x.id]=r;gain[x.id]+=r-anc.i[x.id]-nm*mo(x);dpt[x.id]+=nm*mo(x);inv[x.id]=r});
   cash=real.c;anc={m:mAdd(k,1),i:cp()};dev+=tot()-exT;last=k}
  steps.push({k,b0,ex,exT,real,realT:real?tot():null,diff:real?tot()-exT:null});
  k=mAdd(k,1);n++;pts.push({m:k,v:tot(),a:{c:cash,i:cp()},real:!!real})}
 return{cash,inv,sav,total:tot(),pts,steps,gain,dpt,start,at:k,dev,cdev,last}}
function proj(yrs){
 const c=calc(),n=(yrs||D.yrs)*12,w=wmodel();
 const A=w.sav.map(x=>({n:x.name,v:w.inv[x.id],r:x.rate||0,m:mo(x)}));
 A.push({n:"Konto / Cash",v:w.cash,r:D.cashR,m:c.free});
 const S=A.map(a=>{let v=a.v,q=a.v;const o=[[v,q]];for(let t=1;t<=n;t++){v=v*(1+a.r/1200)+a.m;q+=a.m;o.push([v,q])}return o});
 return{A,S,at:w.at}}
function fser(yrs){const P=proj(yrs),n=yrs*12,o=[];for(let t=0;t<=n;t++)o.push({m:mAdd(P.at,t),v:P.S.reduce((q,a)=>q+a[t][0],0)});return o}
function clDue(){
 if(!D.started)return null;
 const cur=curK(),prev=mAdd(cur,-1),d=new Date().getDate();
 if(prev>=D.start&&!D.cl[prev])return prev;
 if(d>=25&&!D.cl[cur])return cur;
 return null}

/* ===== Ausgaben: Fixkosten abhaken, variable Posten mit Budgetbalken ===== */
const mbar=(S,B,sf)=>'<div class="mb '+pgc(S,B)+'"><i style="width:'+pgw(S,B)+'%"></i><span>'+F(S)+' von '+F(B)+(sf||"")+'</span></div>';
const oc=id=>"U.ep=U.ep=='"+id+"'?null:'"+id+"';R()";
function imv(n){U.im=mAdd(U.im,n);if(U.im>curK())U.im=curK();U.msg="";R()}
/* ===== Eingabe-Fenster (öffnen sich von unten) ===== */
function sheet(h){
 let e=$("sh");if(!e){e=document.createElement("div");e.id="sh";document.body.appendChild(e)}
 e.innerHTML=h?'<div class="shb" onclick="closeSh()"></div><div class="shp"><i class="shg"></i>'+h+'</div>':"";
 e.className=h?"shw":"hide";if(document.body.classList)document.body.classList.toggle("nos",!!h)}
function closeSh(){U.sh=null;sheet("")}
function toast(m){let e=$("tt");if(!e){e=document.createElement("div");e.id="tt";document.body.appendChild(e)}e.textContent=m;e.className="tt on";clearTimeout(toast.t);toast.t=setTimeout(()=>{e.className="tt"},3400)}
const itemOpts=(cat,sel)=>'<option value="">Ohne Posten</option>'+D.items.filter(x=>x.cat==cat).map(x=>'<option value="'+x.id+'"'+(sel==x.id?" selected":"")+'>'+esc(x.name)+'</option>').join("");
function fi(){$("ei").innerHTML=itemOpts($("ec").value,"")}
function openExp(id,pi,pc){
 const e=id?D.exp.find(z=>z.id==id):null;if(id&&!e)return;
 const cs=allCats(),cat=e?e.cat:(pc&&cs.includes(pc)?pc:(trkCats()[0]||cs[0])),today=ymd(new Date()),d=e?e.d:(U.im==curK()?today:U.im+"-15");
 U.sh={t:"exp",id:id||null};
 sheet('<h2>'+(e?"Ausgabe bearbeiten":"Ausgabe erfassen")+'</h2><div class="cr"><div><label>Betrag</label><input id="ea" type="number" step="0.01" inputmode="decimal" value="'+(e?e.amt:"")+'" placeholder="0.00"></div><div><label>Datum</label><input id="ed" type="date" max="'+today+'" value="'+d+'"></div><div><label>Gruppe</label><select id="ec" onchange="fi()">'+cs.map(k=>'<option'+(k==cat?" selected":"")+'>'+k+'</option>').join("")+'</select></div><div><label>Posten</label><select id="ei">'+itemOpts(cat,e?e.item:(pi||""))+'</select></div></div><label>Notiz (optional)</label><input id="en" value="'+(e?esc(e.note||""):"")+'" placeholder="z. B. Wocheneinkauf">'
  +'<label class="ck"><input type="checkbox" id="eo" '+(e&&e.once?"checked":"")+' onchange="$(\'exw\').style.display=this.checked?\'\':\'none\'"> Einmalig und unvorhergesehen</label><div id="exw" style="display:'+(e&&e.once?"":"none")+'"><label>Vom Budget abziehen?</label><select id="ex"><option value="1">Ja, vom Budget abziehen</option><option value="0"'+(e&&e.once&&e.ded===0?" selected":"")+'>Nein, nur festhalten</option></select></div>'
  +'<button class="btn" onclick="addE()">Speichern</button>'+(e?'<button class="btn ghost dng" onclick="delE(\''+e.id+'\')">Löschen</button>':'')+'<button class="lk" onclick="closeSh()">Abbrechen</button>');
 if(!e)setTimeout(()=>{const f=$("ea");if(f&&f.focus)f.focus()},60)}
function quick(id){const x=D.items.find(z=>z.id==id);if(!x)return;openExp(null,id,x.cat)}
function addE(){
 const a=parseFloat(String($("ea").value).replace(",","."));if(!(a>0)){$("ea").focus();return}
 const cat=$("ec").value,item=$("ei").value,once=$("eo").checked?1:0,dd=once&&$("ex").value=="0"?0:1;
 let d=$("ed").value;if(!/^\d{4}-\d{2}-\d{2}$/.test(d))d=ymd(new Date());
 const eid=U.sh&&U.sh.id,rec={d,cat,item,amt:Math.round(a*100)/100,note:$("en").value.trim(),once,ded:dd};
 if(eid){const e=D.exp.find(z=>z.id==eid);if(e)Object.assign(e,rec)}else D.exp.push(Object.assign({id:"x"+Date.now()},rec));
 const m=d.slice(0,7),x=item?D.items.find(z=>z.id==item):null;if(m<=curK())U.im=m;
 let msg;
 if(eid)msg="Änderung gespeichert.";
 else if(!dd)msg="Gespeichert. Die Ausgabe wird nicht vom Budget abgezogen.";
 else if(x&&!x.trk)msg="Gespeichert.";
 else{const s=x&&x.trk?bstat(x,m):gstat(cat,m),nm=x&&x.trk?x.name:cat,r=Math.round(s.rest);msg="Gespeichert. Übrig bei "+nm+": "+F(r)+(r<0?" (über Budget)":"")+"."}
 U.pi=null;closeSh();sv();R();toast(msg)}
function delE(id){if(!confirm("Diese Ausgabe löschen?"))return;D.exp=D.exp.filter(e=>e.id!=id);closeSh();sv();R();toast("Ausgabe gelöscht.")}
function spx(id,k,v){const x=D.items.find(z=>z.id==id);if(x){x[k]=v;sv();R()}}

function openInc(id){
 const e=id?D.oi.find(z=>z.id==id):null;if(id&&!e)return;
 U.sh={t:"inc",id:id||null};
 sheet('<h2>'+(e?"Einnahme bearbeiten":"Einmalige Einnahme")+'</h2><p class="s">Zum Beispiel Bonus, Rückerstattung oder Geschenk. Sie zählt zum Einkommen des Monats und zum Vermögen.</p><div class="cr"><div><label>Betrag</label><input id="ia" type="number" step="0.01" inputmode="decimal" value="'+(e?e.amt:"")+'" placeholder="0.00"></div><div><label>Datum</label><input id="ii" type="date" value="'+(e?e.d:ymd(new Date()))+'"></div></div><label>Bezeichnung</label><input id="in" value="'+(e?esc(e.note||""):"")+'" placeholder="z. B. Bonus">'
  +'<button class="btn" onclick="addI()">Speichern</button>'+(e?'<button class="btn ghost dng" onclick="delI(\''+e.id+'\')">Löschen</button>':'')+'<button class="lk" onclick="closeSh()">Abbrechen</button>');
 if(!e)setTimeout(()=>{const f=$("ia");if(f&&f.focus)f.focus()},60)}
function addI(){
 const a=parseFloat(String($("ia").value).replace(",","."));if(!(a>0)){$("ia").focus();return}
 let d=$("ii").value;if(!/^\d{4}-\d{2}-\d{2}$/.test(d))d=ymd(new Date());
 const eid=U.sh&&U.sh.id,rec={d,amt:Math.round(a*100)/100,note:$("in").value.trim()};
 if(eid){const e=D.oi.find(z=>z.id==eid);if(e)Object.assign(e,rec)}else D.oi.push(Object.assign({id:"o"+Date.now()},rec));
 closeSh();sv();R();toast(eid?"Änderung gespeichert.":"Einnahme gespeichert.")}
function delI(id){if(!confirm("Diese Einnahme löschen?"))return;D.oi=D.oi.filter(e=>e.id!=id);closeSh();sv();R();toast("Einnahme gelöscht.")}

/* ===== Monatsabgleich: echte Kontostände eintragen ===== */
function clDefault(){
 const cur=curK(),prev=mAdd(cur,-1),d=new Date().getDate();
 if(d>=25&&!D.cl[cur])return cur;
 if(prev>=D.start&&!D.cl[prev])return prev;
 return d>=25?cur:(prev>=D.start?prev:cur)}
function openClose(k){
 if(!D.started){closeSh();U.tab="set";R();toast("Lege zuerst das Startvermögen fest.");return}
 k=k&&D.cl!==undefined&&/^\d{4}-\d{2}$/.test(k)?k:clDefault();if(k<D.start)k=D.start;if(k>curK())k=curK();
 U.sh={t:"cl",k};
 const w=wmodel({inc:k}),st=w.steps.find(s=>s.k==k),cl=D.cl[k]||{},opts=[];
 for(let q=curK(),n=0;q>=D.start&&n<60;q=mAdd(q,-1),n++)opts.push(q);
 if(!st){closeSh();return}
 const rows=[["c","Konto / Cash",st.ex.c,cl.c]].concat(w.sav.map(x=>[x.id,x.name,st.ex.i[x.id],cl[x.id]]));
 sheet('<h2>Monatsabgleich</h2><p class="s">Trag die echten Kontostände vom Monatsende ein (E-Banking, Säule 3a, Depot). Die App vergleicht mit ihrer Rechnung. Bei Anlagen siehst du danach Gewinn oder Verlust ohne die Einzahlungen.</p><label>Monatsende</label><select onchange="openClose(this.value)">'+opts.map(q=>'<option value="'+q+'"'+(q==k?" selected":"")+'>'+ML(q)+(D.cl[q]?" ✓":"")+'</option>').join("")+'</select>'
  +rows.map(q=>'<div class="rw"><div>'+esc(q[1])+'<small>Rechnung '+F(q[2])+'</small></div><div class="r"><input id="cl-'+q[0]+'" type="number" inputmode="decimal" data-ex="'+q[2]+'" value="'+Math.round(q[3]!==undefined?q[3]:q[2])+'" oninput="cdiff()"><span class="tg" id="cd-'+q[0]+'"></span></div></div>').join("")
  +'<div class="lg tot"><span>Abweichung gesamt</span><b id="cd-t"></b></div><button class="btn" onclick="saveCl()">Speichern</button>'+(D.cl[k]?'<button class="btn ghost dng" onclick="delCl()">Abgleich löschen</button>':'')+'<button class="lk" onclick="closeSh()">Abbrechen</button>');
 cdiff()}
function cdiff(){
 let t=0;
 ["c"].concat(D.items.filter(x=>SAV.includes(x.cat)).map(x=>x.id)).forEach(id=>{
  const e=$("cl-"+id),s=$("cd-"+id);if(!e||!s)return;
  const d=(parseFloat(String(e.value).replace(",","."))||0)-(+e.getAttribute("data-ex")||0);t+=d;
  s.textContent=sgn(d);s.className="tg "+(Math.abs(d)<.5?"":d>0?"ok":"late")});
 const x=$("cd-t");if(x){x.textContent=sgn(t);x.className=Math.abs(t)<.5?"":t>0?"pos":"neg"}}
function saveCl(){
 const k=U.sh&&U.sh.k;if(!k)return;
 const num=id=>{const e=$("cl-"+id);return e?parseFloat(String(e.value).replace(",","."))||0:0},o={c:num("c")};
 D.items.forEach(x=>{if(SAV.includes(x.cat))o[x.id]=num(x.id)});
 D.cl[k]=o;sv();const w=wmodel(),st=w.steps.find(s=>s.k==k);
 closeSh();R();toast("Abgeglichen: "+ML(k)+(st&&st.diff!=null?". Abweichung zur Rechnung "+sgn(st.diff):"")+".")}
function delCl(){const k=U.sh&&U.sh.k;if(!k||!confirm("Diesen Abgleich löschen?"))return;delete D.cl[k];closeSh();sv();R();toast("Abgleich gelöscht.")}

function ipn(x){
 const q="'"+x.id+"'",s=bstat(x,U.im);
 return'<div class="pn"><button class="btn sm" onclick="quick('+q+')">Ausgabe erfassen</button>'+(x.freq=="y"?'':'<label>Budget anzeigen</label><div class="seg"><button class="'+(x.pv!="y"?"on":"")+'" onclick="spx('+q+',\'pv\',\'m\')">Monatlich</button><button class="'+(x.pv=="y"?"on":"")+'" onclick="spx('+q+',\'pv\',\'y\')">Jährlich</button></div>'+(x.pv=="y"?'':'<label class="ck" style="margin-top:14px"><input type="checkbox" '+(x.carry?"checked":"")+' onchange="spx('+q+',\'carry\',this.checked?1:0)"> Rest in den nächsten Monat übertragen</label>'+(s.carry>0?'<p class="s" style="margin:6px 0 0">Übertrag aus Vormonaten: '+F(s.carry)+'</p>':'')))+'</div>'}
function subHtml(cat,L,row,sum){
 const sb=SUBS[cat],subs={},ks=[];
 L.forEach(p=>{const s=sb?subOf(p.x):"";if(!subs[s]){subs[s]=[];ks.push(s)}subs[s].push(p)});
 let h="";
 ks.forEach(s=>{const A=subs[s];
  if(!s){A.forEach(p=>{h+=row(p,0)});return}
  if(A.length==1&&A[0].x.name.toLowerCase()==s.toLowerCase()){h+=row(A[0],2);return}
  h+='<div class="sub"><span>'+esc(s)+'</span><span>'+(A.length>1?sum(A):"")+'</span></div>';
  A.forEach(p=>{h+=row(p,1)})});
 return h}
function igroup(cat,m){
 const mm=+m.slice(5),L=D.items.filter(x=>x.cat==cat&&(x.freq!="y"||+x.mon==mm));
 if(!L.length)return"";
 const g=gstat(cat,m),allFix=L.every(x=>!x.trk),fr=sumE(e=>e.cat==cat&&!e.item&&e.d.slice(0,7)==m&&ded(e));
 const rowF=(x,lv)=>{const k=pk(x.id,m),ok=!!D.paid[k],ex=sumE(e=>e.item==x.id&&e.d.slice(0,7)==m&&ded(e));
  return'<div class="rw l'+lv+(ok?" done":"")+'"><button class="o'+(ok?" on":"")+'" onclick="tg(\''+k+'\')" aria-label="Bezahlt">'+(ok?"✓":"")+'</button><div>'+esc(x.name)+(ex>0?'<small>+ '+Fd(ex)+' zusätzlich</small>':'')+'</div><b>'+Fd(x.amt)+'</b><button class="x" onclick="quick(\''+x.id+'\')" aria-label="Weitere Ausgabe erfassen">+</button></div>'};
 const rowT=(x,lv)=>{const s=bstat(x,m);
  return'<div class="rw ed l'+lv+'" onclick="'+oc(x.id)+'"><div>'+esc(x.name)+mbar(s.S,s.B,s.pv=="y"?" im Jahr":"")+'</div><b class="nw '+(s.rest<0?"neg":"pos")+'">'+F(s.rest)+'</b></div>'+(U.ep==x.id?ipn(x):"")};
 if(L.length==1&&!fr){
  const x=L[0];if(!x.trk)return'<div class="card">'+rowF(x,3)+'</div>';
  const s=bstat(x,m);
  return'<div class="card"><div class="gt ed" onclick="'+oc(x.id)+'"><span>'+dot(cat)+'<b>'+esc(x.name)+'</b></span><b class="nw '+(s.rest<0?"neg":"pos")+'">'+(s.rest<0?"Über Budget "+F(-s.rest):"Rest "+F(s.rest))+'</b></div>'+mbar(s.S,s.B,s.pv=="y"?" im Jahr":"")+(U.ep==x.id?ipn(x):"")+'</div>'}
 const off=L.filter(x=>!x.trk&&!D.paid[pk(x.id,m)]).reduce((s,x)=>s+x.amt,0);
 const rt=allFix?(off>0?"Offen "+F(off):"Alles bezahlt"):(g.rest<0?"Über Budget "+F(-g.rest):"Rest "+F(g.rest));
 let h='<div class="card"><div class="gt"><span>'+dot(cat)+'<b>'+cat+'</b></span><b class="nw '+((allFix?off<=0:g.rest>=0)?"pos":"neg")+'">'+rt+'</b></div>'+mbar(g.S,g.B);
 h+=subHtml(cat,L.map(x=>({x})),(p,lv)=>p.x.trk?rowT(p.x,lv):rowF(p.x,lv),()=>"");
 if(fr>0)h+='<div class="rw l1"><div>Weitere Ausgaben</div><b>−'+Fd(fr)+'</b></div>';
 return h+'</div>'}
/* ===== Grafiken ===== */
let GID=0;
function gauge(S,B,rest){
 const r=78,C=2*Math.PI*r,p=B>0?Math.min(S/B,1):0,bad=B>0&&S>B,col=bad?"#ff9a7a":(B>0&&S>B*.85?"#ffd166":"#fff");
 return'<svg viewBox="0 0 200 200" class="gg"><circle cx="100" cy="100" r="'+r+'" fill="none" stroke="rgba(255,255,255,.17)" stroke-width="15"/><circle cx="100" cy="100" r="'+r+'" fill="none" stroke="'+col+'" stroke-width="15" stroke-linecap="round" stroke-dasharray="'+(p*C).toFixed(1)+' '+C.toFixed(1)+'" transform="rotate(-90 100 100)"/><text x="100" y="82" class="gt1">'+(bad?"zu viel":"übrig")+'</text><text x="100" y="114" class="gt2">'+F(rest)+'</text><text x="100" y="136" class="gt1">von '+F(B)+'</text></svg>'}
function rng(P,l1,l2){
 const t=P.reduce((s,p)=>s+Math.max(p[1],0),0),r=44,C=2*Math.PI*r;let o=0,s='<svg viewBox="0 0 120 120" class="dn"><g transform="rotate(-90 60 60)" fill="none" stroke-width="15"><circle cx="60" cy="60" r="'+r+'" stroke="var(--sunk)"/>';
 if(t>0)P.forEach(p=>{const l=Math.max(p[1],0)/t*C,g=Math.max(l-1.6,0);if(l>0)s+='<circle cx="60" cy="60" r="'+r+'" stroke="'+p[2]+'" stroke-dasharray="'+g.toFixed(2)+' '+(C-g).toFixed(2)+'" stroke-dashoffset="'+(-o).toFixed(2)+'"/>';o+=l});
 return s+'</g><text x="60" y="57" class="t1">'+l1+'</text><text x="60" y="71" class="t2">'+l2+'</text></svg>'}
function spk(v,col){
 if(v.length<2)return"";
 const mn=Math.min(...v),mx=Math.max(...v),p=v.map((y,i)=>(i/(v.length-1)*100).toFixed(1)+","+(30-(y-mn)/((mx-mn)||1)*28).toFixed(1)),L=p[p.length-1].split(",");
 return'<svg viewBox="0 0 104 34" class="spk" preserveAspectRatio="none"><polyline points="'+p.join(" ")+'" fill="none" stroke="'+col+'" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>'}
function wchart(hs,fs,big){
 const all=hs.concat(fs),idx=k=>(+k.slice(0,4))*12+(+k.slice(5)-1),i0=idx(all[0].m),span=Math.max(idx(all[all.length-1].m)-i0,1),v=all.map(p=>p.v),mn=Math.min(...v),mx=Math.max(...v),pad=(mx-mn)*.14||Math.abs(mx)*.05||1,lo=mn-pad,hi=mx+pad,W=330,H=big?160:118,f=n=>n.toFixed(1),id="wg"+(++GID);
 const P=p=>f((idx(p.m)-i0)/span*W)+","+f(H-(p.v-lo)/(hi-lo)*H),pl=a=>a.map(P).join(" "),L=hs[hs.length-1],xs=(idx(L.m)-i0)/span*W,xy=P(L).split(",");
 let s='<svg viewBox="0 -6 340 '+(H+12)+'" class="wch"><defs><linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--pri);stop-opacity:.32"/><stop offset="1" style="stop-color:var(--pri);stop-opacity:0"/></linearGradient></defs>';
 [0,.5,1].forEach(q=>{const y=H-q*H;s+='<line x1="0" x2="'+W+'" y1="'+f(y)+'" y2="'+f(y)+'" stroke="var(--ln)" stroke-width="1"/><text x="'+(W+4)+'" y="'+f(y+3)+'" class="t3">'+K(lo+(hi-lo)*q)+'</text>'});
 if(hs.length>1)s+='<polygon points="0,'+H+' '+pl(hs)+' '+f(xs)+','+H+'" fill="url(#'+id+')"/><polyline points="'+pl(hs)+'" fill="none" stroke="var(--pri)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>';
 if(fs.length>1)s+='<line x1="'+f(xs)+'" x2="'+f(xs)+'" y1="0" y2="'+H+'" stroke="var(--mu)" stroke-width="1" stroke-dasharray="3 4" opacity=".6"/><polyline points="'+pl(fs)+'" fill="none" stroke="var(--pos)" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round"/>';
 s+='<circle cx="'+xy[0]+'" cy="'+xy[1]+'" r="6" fill="var(--gold)" stroke="var(--sf)" stroke-width="2.5"/></svg><div class="ax"><span>'+ML(all[0].m)+'</span>'+(fs.length>1?'<span>heute</span>':'')+'<span>'+ML(all[all.length-1].m)+'</span></div>';
 return s}
const legendRow=(k,v,tot)=>'<div class="lg"><span>'+dot(k)+k+'<em>'+Math.round(v/(tot||1)*100)+' %</em></span><b>'+F(v)+'</b></div>';

/* ===== Vermögenskarte ===== */
function wcard(big){
 if(!D.started)return'<div class="card"><span class="lb">Vermögen</span><p class="s" style="margin:8px 0 0">Trag dein Startvermögen ein, dann siehst du hier Verlauf und Prognose.</p><button class="btn" onclick="tab(\'set\')">Startvermögen festlegen</button></div>';
 const w=wmodel(),hs=(D.past||[]).concat(w.pts),d=w.total-hs[0].v,hr=U.hr==undefined?1:U.hr,fs=hr>0?fser(hr):[];
 const ch=[[0,"Verlauf"],[1,"+1 J."],[5,"+5 J."],[10,"+10 J."]].map(o=>'<button class="'+(hr==o[0]?"on":"")+'" onclick="U.hr='+o[0]+';R()">'+o[1]+'</button>').join("");
 let h='<div class="card"><div class="ch"><div><span class="lb">Vermögen</span><b class="big2">'+F(w.total)+'</b></div>'+(hs.length>1?'<span class="chp '+(d>=0?"up":"dn")+'">'+(d>=0?"▲ ":"▼ ")+F(Math.abs(d))+'<small>seit '+ML(hs[0].m)+'</small></span>':'')+'</div>'+wchart(hs,fs,big)+'<div class="chips">'+ch+'</div>';
 if(fs.length>1)h+='<div class="lg"><span>Prognose '+ML(fs[fs.length-1].m)+'</span><b>'+F(fs[fs.length-1].v)+'</b></div>';
 if(w.last)h+='<div class="lg"><span>Letzter Abgleich '+ML(w.last)+'</span><b class="'+(w.dev>=0?"pos":"neg")+'">'+sgn(w.dev)+'</b></div>';
 return h+'</div>'}
function nudge(){
 const k=clDue();if(!k)return"";
 return'<div class="card nudge"><div><b>Monatsabgleich '+ML(k)+'</b><small>Echte Kontostände eintragen und mit der App vergleichen</small></div><button class="btn sm" onclick="openClose(\''+k+'\')">Abgleichen</button></div>'}

/* ===== Ausgaben dieses Monats ===== */
function catSpend(m){
 const by={};fixDue(m).forEach(x=>{if(D.paid[pk(x.id,m)])by[x.cat]=(by[x.cat]||0)+x.amt});
 D.exp.forEach(e=>{if(e.d.slice(0,7)==m)by[e.cat]=(by[e.cat]||0)+e.amt});return by}
function hspend(m){
 const by=catSpend(m),keys=Object.keys(by).filter(k=>by[k]>0).sort((a,b)=>by[b]-by[a]),tot=keys.reduce((s,k)=>s+by[k],0);
 return'<div class="card"><h2>Ausgaben nach Kategorie</h2>'+(tot>0?rng(keys.map(k=>[k,by[k],CC[k]||"#94a3b8"]),"ausgegeben",F(tot))+keys.slice(0,6).map(k=>legendRow(k,by[k],tot)).join("")+(keys.length>6?'<div class="lg"><span>Weitere</span><b>'+F(keys.slice(6).reduce((s,k)=>s+by[k],0))+'</b></div>':""):'<p class="s" style="margin:6px 0 0">Noch nichts ausgegeben. Hake Fixkosten ab oder erfasse Ausgaben.</p>')+'</div>'}
function hero(m){
 const t=mtot(m),n=new Date(),isC=m==curK(),last=new Date(+m.slice(0,4),+m.slice(5),0).getDate(),left=isC?last-n.getDate():0,pd=isC&&t.rest>0?t.rest/(left+1):0;
 const tl=(b,s)=>'<div><b>'+b+'</b><span>'+s+'</span></div>';
 return'<div class="hero"><div class="hh"><span>Budget '+MN[+m.slice(5)-1]+'</span>'+(isC?'<i>'+(left?"noch "+left+" Tage":"letzter Tag")+'</i>':'')+'</div>'+gauge(t.S,t.B,t.rest)+'<div class="g">'+tl(F(t.S),"ausgegeben")+tl(F(t.B),"Budget")+(isC?tl(F(pd),"pro Tag"):tl(F(t.rest),"Rest"))+'</div><div class="two"><button class="btn hb2" onclick="openExp()">+ Ausgabe</button><button class="btn hb3" onclick="openInc()">+ Einnahme</button></div></div>'}
function cmp3(m){
 const B=mtot(m).B,I=incM(m),S=realM(m),mx=Math.max(I,B,S,1);
 const row=(l,v,col)=>'<div class="hc"><span>'+l+'</span><div class="mb"><i style="width:'+(v/mx*100).toFixed(1)+'%;background:'+col+'"></i><span>'+F(v)+'</span></div></div>';
 return'<div class="card"><h2>Einnahmen, Budget, Ausgaben</h2>'+row("Einnahmen",I,"var(--pos)")+row("Budget",B,"var(--pri)")+row("Ausgaben",S,S>B?"var(--neg)":"var(--warn)")+'</div>'}
function bookings(m){
 const L=D.exp.map(e=>({k:"e",e})).concat(D.oi.map(e=>({k:"i",e}))).filter(p=>p.e.d.slice(0,7)==m).sort((a,b)=>b.e.d.localeCompare(a.e.d)||b.e.id.localeCompare(a.e.id));
 return'<div class="card"><h2>Buchungen</h2>'+(L.length?L.map(p=>{const e=p.e,dt=e.d.slice(8)+"."+e.d.slice(5,7)+".";
  if(p.k=="i")return'<div class="rw ed" onclick="openInc(\''+e.id+'\')"><div><span class="bi">+</span>'+esc(e.note||"Einmalige Einnahme")+'<small>'+dt+'</small></div><b class="pos">+'+Fd(e.amt)+'</b><span class="chev">›</span></div>';
  const x=e.item?D.items.find(z=>z.id==e.item):null;
  return'<div class="rw ed" onclick="openExp(\''+e.id+'\')"><div>'+dot(e.cat)+esc(x?x.name:e.cat)+'<small>'+dt+(e.note?" · "+esc(e.note):"")+(e.once?" · einmalig":"")+'</small></div><b>−'+Fd(e.amt)+'</b><span class="chev">›</span></div>'}).join(""):'<p class="s" style="margin:0">Noch keine Buchungen. Tippe auf eine Buchung, um sie zu bearbeiten.</p>')+'</div>'}
function tMonth(){
 const m=U.im,cur=curK();
 let h='<div class="mn"><button onclick="imv(-1)" aria-label="Voriger Monat">‹</button><h2>'+ML(m)+'</h2><button onclick="imv(1)" '+(m>=cur?"disabled":"")+' aria-label="Nächster Monat">›</button></div>';
 h+=hero(m)+hspend(m)+cmp3(m);
 allCats().forEach(c=>{h+=igroup(c,m)});
 return h+bookings(m)}
function tAus(){
 const sg=[["m","Monat"],["b","Budget"],["e","Einkommen"]];
 let h=ph("Ausgaben")+'<div class="seg" style="margin-bottom:14px">'+sg.map(s=>'<button class="'+((U.as||"m")==s[0]?"on":"")+'" onclick="U.as=\''+s[0]+'\';R()">'+s[1]+'</button>').join("")+'</div>';
 if(U.as=="b")return h+tBudget();
 if(U.as=="e")return h+tInc();
 return h+'<button class="btn ghost imb" onclick="tab(\'imp\')">CSV-Import vom E-Banking</button>'+tMonth()}

/* ===== Start ===== */
function hgoals(){
 if(!D.goals.length)return"";
 return'<div class="card"><div class="ch"><h2>Sparziele</h2><button class="lk2" onclick="tab(\'goal\')">Alle ›</button></div><div class="gr">'+D.goals.map((g,i)=>{const r=gc(g),have=Math.min(g.have||0,r.need),p=r.need>0?have/r.need*100:0,m=r.r>0?r.r:(r.req||0);return'<div class="gi" onclick="tab(\'goal\')">'+ring(p,76,PC[i%PC.length])+'<b>'+esc(g.name)+'</b><span>'+(r.left>0?"noch "+F(r.left):"erreicht")+'</span>'+(r.left>0&&m>0?'<em>'+F(m)+' / Mt.</em>':'')+'</div>'}).join("")+'</div></div>'}
function hflow(c){
 const P=[["Steuern (geschätzt)",c.taxM,"#f59e0b"],["Ausgaben (Budget)",c.exp,"#3b82f6"],["Vorsorge und Anlagen",c.sav,"#8b5cf6"],["Frei zum Sparen",Math.max(c.free,0),"#10b981"]];
 return'<div class="card"><h2>Wohin dein Einkommen fliesst</h2>'+rng(P,"netto pro Monat",F(c.netM))+P.map(p=>'<div class="lg"><span><u style="background:'+p[2]+'"></u>'+p[0]+'</span><b>'+F(p[1])+'</b></div>').join("")+'</div>'}
function tHome(){
 const c=calc(),n=new Date();
 return ph("Übersicht",DN[n.getDay()]+", "+n.getDate()+". "+MN[n.getMonth()])+hero(curK())+nudge()+wcard(0)+hspend(curK())+hgoals()+hflow(c)}

function pn(i){
 const x=D.items[i],sb=SUBS[x.cat],cs=Object.keys(CC).filter(k=>k!="Auto"||carOn()||x.cat=="Auto");
 return'<div class="pn"><div class="cr"><div><label>Bezeichnung</label><input placeholder="leer = Untergruppe" value="'+esc(x.name)+'" onchange="ue('+i+',\'name\',this.value)"></div><div><label>Betrag '+(x.freq=="y"?"pro Jahr":"pro Monat")+'</label><input type="number" inputmode="decimal" value="'+x.amt+'" onchange="ue('+i+',\'amt\',+this.value)"></div><div><label>Gruppe</label><select onchange="ue('+i+',\'cat\',this.value)">'+cs.map(k=>'<option'+(x.cat==k?" selected":"")+'>'+k+'</option>').join("")+'</select></div>'+(sb?'<div><label>Untergruppe</label><select onchange="ue('+i+',\'sub\',this.value)">'+sb.map(s=>'<option'+(subOf(x)==s?" selected":"")+'>'+s+'</option>').join("")+'</select></div>':'')+'<div><label>Rhythmus</label><select onchange="ue('+i+',\'freq\',this.value)"><option value="m"'+(x.freq=="m"?" selected":"")+'>monatlich</option><option value="y"'+(x.freq=="y"?" selected":"")+'>jährlich</option></select></div><div><label>Zahltag (optional)</label><input type="number" min="1" max="31" inputmode="numeric" value="'+(x.day>0?x.day:"")+'" onchange="ue('+i+',\'day\',+this.value||0)"></div>'+(x.freq=="y"?'<div><label>Monat der Zahlung</label><select onchange="ue('+i+',\'mon\',+this.value)">'+MN.map((m,k)=>'<option value="'+(k+1)+'"'+(x.mon==k+1?" selected":"")+'>'+m+'</option>').join("")+'</select></div>':'')+'</div>'
  +(SAV.includes(x.cat)?'':'<label>Art</label><div class="seg"><button class="'+(!x.trk?"on":"")+'" onclick="ue('+i+',\'trk\',0)">Fixbetrag</button><button class="'+(x.trk?"on":"")+'" onclick="ue('+i+',\'trk\',1)">Variabel</button></div>')
  +'<div class="two"><button class="btn ghost" onclick="te(null)">Fertig</button><button class="btn ghost dng" onclick="if(confirm(\'Diesen Posten löschen?\'))di('+i+')">Löschen</button></div></div>'}
function ue(i,k,v){if(k=="name"&&!String(v).trim()){const sb=SUBS[D.items[i].cat]?subOf(D.items[i]):"";if(sb)v=sb;else return R()}D.items[i][k]=v;if(k=="cat")D.items[i].sub="";if(k=="freq")D.items[i].pv=v=="y"?"y":"m";sv();R()}
function tBudget(){
 const seg=(a,b,va,vb,cur,fa,fb)=>'<div class="seg" style="margin-bottom:12px"><button class="'+(cur==va?"on":"")+'" onclick="'+fa+'">'+a+'</button><button class="'+(cur==vb?"on":"")+'" onclick="'+fb+'">'+b+'</button></div>';
 let h="";
 const c=calc(),k=U.bv=="y"?12:1;
 h+=seg("Monatlich","Jährlich","m","y",U.bv=="y"?"y":"m","U.bv=\'m\';R()","U.bv=\'y\';R()");
 h+='<div class="card">'+[["Einkommen (netto)",c.netM*k],["Steuern (geschätzt)",-c.taxM*k],["Ausgaben",-c.exp*k],["Vorsorge und Anlagen",-c.sav*k]].map(r=>'<div class="lg"><span>'+r[0]+'</span><b>'+(r[1]<0?"−":"")+F(Math.abs(r[1]))+'</b></div>').join("")+'<div class="lg tot"><b>Frei zum Sparen</b><b class="'+(c.free<0?"neg":"pos")+'">'+F(c.free*k)+'</b></div></div>';
const row=(p,lv)=>{const x=p.x;return'<div class="rw ed l'+lv+'" onclick="te(\''+x.id+'\')"><div>'+(lv==3?dot(x.cat):"")+esc(x.name)+'</div><b>'+F(mo(x)*k)+'</b><span class="chev">›</span></div>'+(U.ed==x.id?pn(p.i):"")};
 Object.keys(CC).forEach(cat=>{
  const L=D.items.map((x,i)=>({x,i})).filter(p=>p.x.cat==cat);if(!L.length)return;
  if(L.length==1){h+='<div class="card">'+row(L[0],3)+'</div>';return}
  h+='<div class="card"><div class="gt"><span>'+dot(cat)+'<b>'+cat+'</b></span><b>'+F(c.by[cat]*k)+'</b></div>'+subHtml(cat,L,row,A=>F(A.reduce((t,p)=>t+mo(p.x),0)*k))+'</div>'});
 if(!U.ab)return h+'<button class="btn" onclick="U.ab=1;R()">+ Posten hinzufügen</button>';
 return h+'<div class="card"><h2>Neuer Posten</h2><label>Bezeichnung (leer = Name der Untergruppe)</label><input id="nn" placeholder="z. B. Spotify"><div class="cr"><div><label>Gruppe</label><select id="nc" onchange="fs()">'+Object.keys(CC).filter(k=>k!="Auto"||carOn()).map(k=>'<option>'+k+'</option>').join("")+'</select></div><div><label>Betrag</label><input id="na" type="number" inputmode="decimal"></div><div id="nsw" style="display:none"><label>Untergruppe</label><select id="ns"></select></div><div><label>Rhythmus</label><select id="nf" onchange="$(\'nm\').parentNode.style.display=this.value==\'y\'?\'\':\'none\'"><option value="m">monatlich</option><option value="y">jährlich</option></select></div><div><label>Zahltag (optional)</label><input id="nd" type="number" min="1" max="31" inputmode="numeric" placeholder="automatisch"></div><div style="display:none"><label>Monat der Zahlung</label><select id="nm">'+MN.map((m,i)=>'<option value="'+(i+1)+'">'+m+'</option>').join("")+'</select></div></div><label class="ck" style="margin-top:14px"><input id="nt" type="checkbox"> Variabel (Budgetbalken statt Häkchen)</label><button class="btn" onclick="ai()">Hinzufügen</button><button class="lk" onclick="U.ab=0;R()">Abbrechen</button></div>'}
function ai(){let n=$("nn").value.trim();const a=+$("na").value,k=$("nc").value,sub=SUBS[k]?$("ns").value:"";if(!n&&sub)n=sub;if(!n||!(a>0))return;const f=$("nf").value;D.items.push({id:"n"+Date.now(),name:n,cat:k,sub:sub,amt:a,freq:f,day:+$("nd").value||0,mon:+$("nm").value,bal:0,rate:k=="Vorsorge"?2:5,trk:$("nt").checked?1:0,pv:f=="y"?"y":"m",carry:0});U.ab=0;sv();R()}

/* ===== Vermögen ===== */
/* ===== Startvermögen (Einstellungen) ===== */
function wform(md){
 const r=v=>Math.round(v),first=md==1;
 const rows=[["c","Konto / Cash",D.cash]].concat(D.items.filter(x=>SAV.includes(x.cat)).map(x=>[x.id,x.name,+x.bal||0]));
 const tt=first?"Startvermögen festlegen":"Startvermögen korrigieren";
 const tx=first?"Trag ein, was du heute auf deinen Konten hast. Danach rechnet die App jeden Monat Einnahmen und Ausgaben dazu. Am Monatsende gleichst du mit den echten Kontoständen ab.":"Hier änderst du die Werte vom Start, falls etwas nicht stimmt. Alles danach wird neu berechnet, deine Monatsabgleiche bleiben erhalten.";
 return'<div class="card"><h2>'+tt+'</h2><p class="s">'+tx+'</p><label for="wm'+md+'">Beginn der Aufzeichnung</label><input id="wm'+md+'" type="month" value="'+(first?curK():D.start)+'" max="'+curK()+'">'+rows.map(q=>'<div class="rw"><div>'+esc(q[1])+'</div><input id="wb'+md+'-'+q[0]+'" type="number" inputmode="decimal" value="'+r(q[2])+'"></div>').join("")+'<button class="btn" onclick="setBal('+md+')">Speichern</button>'+(first?'':'<button class="lk" onclick="U.sc=0;R()">Abbrechen</button>')+'</div>'}
function setBal(md){
 const P="wb"+md+"-";
 D.cash=+$(P+"c").value||0;D.items.forEach(x=>{if(SAV.includes(x.cat)){const e=$(P+x.id);if(e)x.bal=+e.value||0}});
 const v=$("wm"+md).value;D.start=/^\d{4}-\d{2}$/.test(v)?v:curK();
 D.started=1;U.sc=0;sv();R();toast("Startvermögen gespeichert.")}

/* ===== Vermögen ===== */
function tAbgl(){
 const w=wmodel(),S=w.steps.filter(s=>s.real).slice(-6).reverse();
 let h='<div class="card"><div class="ch"><div><span class="lb">Monatsabgleich</span><b class="big3">'+(w.last?ML(w.last):"Noch keiner")+'</b></div><button class="btn sm" style="width:auto;margin:0" onclick="openClose()">Abgleichen</button></div>';
 if(S.length)h+='<p class="s" style="margin-top:10px">Echter Kontostand gegen die Rechnung der App. Tippe auf einen Monat, um ihn zu ändern.</p>'+S.map(s=>'<div class="rw ed" onclick="openClose(\''+s.k+'\')"><div>'+ML(s.k)+'<small>Rechnung '+F(s.exT)+'</small></div><div class="r"><b>'+F(s.realT)+'</b><span class="tg '+(Math.abs(s.diff)<.5?"":s.diff>0?"ok":"late")+'">'+sgn(s.diff)+'</span></div></div>').join("")+'<div class="lg tot"><span>Abweichung gesamt</span><b class="'+(w.dev>=0?"pos":"neg")+'">'+sgn(w.dev)+'</b></div>';
 else h+='<p class="s" style="margin:10px 0 0">Gleiche am Monatsende deine echten Kontostände ab. So siehst du, ob die Rechnung der App stimmt, und bei Anlagen, ob du Gewinn oder Verlust gemacht hast.</p>';
 return h+'</div>'}
function wsplit(){
 if(!D.started)return"";
 const w=wmodel(),A=[["Konto / Cash",w.cash]].concat(w.sav.map(x=>[x.name,w.inv[x.id]])),P=A.map((a,i)=>[a[0],a[1],PC[i%PC.length]]),t=w.total;
 return'<div class="card"><h2>Zusammensetzung</h2>'+rng(P,"Vermögen",F(t))+P.map(p=>'<div class="lg"><span><u style="background:'+p[2]+'"></u>'+esc(p[0])+'<em>'+Math.round(Math.max(p[1],0)/(t||1)*100)+' %</em></span><b>'+F(p[1])+'</b></div>').join("")+'</div>'}
function tAcc(){
 if(!D.started)return'<div class="card"><p class="s" style="margin:0">Trag zuerst dein Startvermögen ein.</p><button class="btn" onclick="tab(\'set\')">Startvermögen festlegen</button></div>';
 const w=wmodel(),ser=id=>w.pts.map(p=>id=="c"?p.a.c:p.a.i[id]);
 let h='<div class="card"><div class="ch"><div><span class="lb">Konto / Cash</span><b class="big3">'+F(w.cash)+'</b></div>'+spk(ser("c"),"var(--pri)")+'</div>'+(w.last?'<div class="lg"><span>Abweichung zur Rechnung</span><b class="'+(w.cdev>=0?"pos":"neg")+'">'+sgn(w.cdev)+'</b></div>':'<p class="s" style="margin:8px 0 0">Nach dem ersten Abgleich siehst du, wie genau die Rechnung ist.</p>')+'</div>';
 w.sav.forEach((x,i)=>{
  const g=w.gain[x.id],basis=(w.start.i[x.id]||0)+w.dpt[x.id],pc=basis>0?g/basis*100:0;
  h+='<div class="card"><div class="ch"><div><span class="lb">'+esc(x.name)+'</span><b class="big3">'+F(w.inv[x.id])+'</b></div>'+spk(ser(x.id),PC[(i+1)%PC.length])+'</div>'
   +(w.last?'<div class="gl2 '+(g>=0?"up":"dn")+'"><span>'+(g>=0?"▲ Gewinn":"▼ Verlust")+'</span><b>'+sgn(g)+'</b><em>'+(pc>=0?"+":"−")+Math.abs(pc).toFixed(1)+' %</em></div><div class="lg"><span>Einzahlungen seit Start</span><b>'+F(w.dpt[x.id])+'</b></div>':'<p class="s" style="margin:8px 0 0">Gleiche den Kontostand am Monatsende ab, dann siehst du hier Gewinn oder Verlust ohne deine Einzahlungen.</p>')+'</div>'});
 return h}
function tWea(){
 const seg=[["ov","Übersicht"],["acc","Konten"],["pf","Portfolio"],["prog","Prognose"]],cu=U.ws||"ov";
 const sg=ph("Vermögen")+'<div class="seg" style="margin-bottom:14px">'+seg.map(s=>'<button class="'+(cu==s[0]?"on":"")+'" onclick="U.ws=\''+s[0]+'\';R()">'+s[1]+'</button>').join("")+'</div>';
 if(cu=="prog")return sg+'<div class="card" id="wc"></div><div class="card"><h2>Zeitraum</h2><div class="seg" style="margin-top:8px">'+[1,5,10,20,30].map(y=>'<button class="'+(D.yrs==y?"on":"")+'" onclick="D.yrs='+y+';sv();R()">'+y+' J.</button>').join("")+'</div></div><div class="card"><h2>Rendite pro Konto</h2><p class="s">Erwartete Rendite pro Jahr für die Prognose.</p>'+D.items.map((x,i)=>[x,i]).filter(p=>SAV.includes(p[0].cat)).map(p=>'<div class="rw"><div>'+esc(p[0].name)+'<small>'+F(mo(p[0]))+' pro Monat</small></div><input class="sm" type="number" step="0.1" inputmode="decimal" value="'+(p[0].rate||0)+'" onchange="ue('+p[1]+',\'rate\',+this.value)"><span class="u">%</span></div>').join("")+'<div class="rw"><div>Konto / Cash</div><input class="sm" type="number" step="0.1" inputmode="decimal" value="'+D.cashR+'" onchange="D.cashR=+this.value;sv();R()"><span class="u">%</span></div></div>';
 if(cu=="acc")return sg+tAcc();
 if(cu=="pf")return tPf(sg);
 return sg+wcard(1)+tAbgl()+wsplit()}
function wc(){
 const{A,S}=proj(),n=D.yrs*12,end=S.reduce((s,o)=>s+o[n][0],0),inn=S.reduce((s,o)=>s+o[n][1],0),y=new Date().getFullYear();
 $("wc").innerHTML='<h2>Vermögen in '+yl(D.yrs)+'</h2><b class="big2">'+F(end)+'</b><p class="s">Eingezahlt '+F(inn)+', erwartete Rendite '+F(end-inn)+'. Die Prognose ist eine Annahme und keine Garantie.</p>'+area(S)+'<div class="ax"><span>'+y+'</span><span>'+(y+D.yrs)+'</span></div>'+A.map((a,k)=>'<div class="lg"><span><u style="background:'+PC[k%PC.length]+'"></u>'+esc(a.n)+'<em>'+a.r+' % p. a.</em></span><b>'+F(S[k][n][0])+'</b></div>').join("")}

/* ===== Sparziele ===== */
function ring(p,sz,col){const r=36,C=2*Math.PI*r,d=Math.max(0,Math.min(100,p))/100*C;return'<svg viewBox="0 0 90 90" width="'+sz+'" height="'+sz+'"><circle cx="45" cy="45" r="'+r+'" fill="none" stroke="var(--ln)" stroke-width="9"/><circle cx="45" cy="45" r="'+r+'" fill="none" stroke="'+col+'" stroke-width="9" stroke-linecap="round" stroke-dasharray="'+d.toFixed(1)+' '+C.toFixed(1)+'" transform="rotate(-90 45 45)"/><text x="45" y="51" text-anchor="middle" style="font-size:19px;font-weight:800;fill:var(--tx)">'+Math.round(p)+' %</text></svg>'}
function gchart(g,r){
 const n=Math.min(Math.max(r.mo,1),120),W=320,H=90,have=g.have||0,v=[];for(let t=0;t<=n;t++)v.push(Math.min(r.need,have+r.r*t));
 const mx=Math.max(r.need,1),X=t=>(t/n*W).toFixed(1),Y=y=>(H-y/mx*H).toFixed(1),p=v.map((y,t)=>X(t)+","+Y(y)).join(" ");
 return'<svg viewBox="0 0 320 96" style="width:100%;display:block;margin-top:12px"><line x1="0" x2="320" y1="0" y2="0" stroke="var(--gold)" stroke-dasharray="4 4" stroke-width="1.5"/><polygon points="0,'+H+' '+p+' '+W+','+H+'" fill="var(--pri)" opacity=".13"/><polyline points="'+p+'" fill="none" stroke="var(--pri)" stroke-width="2.5" stroke-linejoin="round"/></svg><div class="ax"><span>heute</span><span>'+MN[r.done.getMonth()]+' '+r.done.getFullYear()+'</span></div>'}
function gdep(i){const e=$("gd"+i),v=parseFloat(String(e.value).replace(",","."));if(!(v>0))return;D.goals[i].have=(D.goals[i].have||0)+v;sv();R()}
function gcard(g,i){
 const r=gc(g),have=g.have||0,pct=r.need>0?Math.min(100,have/r.need*100):0,col=PC[i%PC.length],P=g.target,G=calc().gross>0?calc().gross:calc().net*1.15;
 const f=(k,l,t,v)=>'<div><label>'+l+'</label><input type="'+t+'"'+(t=="number"?' inputmode="decimal"':'')+' value="'+v+'" onchange="ug('+i+',\''+k+'\','+(t=="number"?"+this.value":"this.value")+')"></div>';
 const tile=(b,s)=>'<div class="tile"><b>'+b+'</b><span>'+s+'</span></div>';
 let h='<div class="card goal"><div class="gh">'+ring(pct,84,col)+'<div><b class="gn">'+esc(g.name)+'</b><em>'+GT[g.type]+'</em><span class="gl">'+(r.left>0?"Noch "+F(r.left):"Ziel erreicht")+'</span></div></div>';
 h+='<div class="pg" style="margin-top:12px"><i style="width:'+pct.toFixed(1)+'%;background:'+col+'"></i></div><div class="ax"><span>'+F(have)+' gespart</span><span>Ziel '+F(r.need)+'</span></div>';
 let when="–";if(r.left<=0)when="erreicht";else if(r.r>0)when=MN[r.done.getMonth()].slice(0,3)+" "+r.done.getFullYear();
 h+='<div class="tiles">'+tile(r.r>0?F(r.r):(r.req?F(r.req):"–"),r.r>0?"Sparrate / Mt.":(r.req?"nötig / Mt.":"Sparrate / Mt."))+tile(r.left<=0?"–":(r.r>0?dur(r.mo):"–"),"Dauer")+tile(when,"erreicht im")+'</div>';
 if(r.left>0&&r.r>0)h+=gchart(g,r);
 if(r.left>0&&r.r>0&&r.md>0)h+='<p class="s" style="margin:10px 0 0">'+(r.req>r.r+.5?"Für "+MN[+g.date.slice(5,7)-1]+" "+g.date.slice(0,4)+" musst du "+F(r.req)+" pro Monat sparen.":"Mit deiner Sparrate erreichst du den Zielmonat rechtzeitig.")+'</p>';
 else if(r.left>0)h+='<p class="s" style="margin:10px 0 0">'+(r.md>0?"Bis "+MN[+g.date.slice(5,7)-1]+" "+g.date.slice(0,4)+" musst du "+F(r.req)+" pro Monat sparen.":"Trag eine Sparrate oder einen Zielmonat ein, dann rechne ich es aus.")+'</p>';
 if(r.left>0)h+='<div class="dep"><input id="gd'+i+'" type="number" inputmode="decimal" placeholder="Einzahlung"><button class="btn sm" onclick="gdep('+i+')">Einzahlen</button></div>';
 h+='<button class="lk" onclick="U.ge=U.ge==\''+g.id+'\'?null:\''+g.id+'\';R()">'+(U.ge==g.id?"Schliessen":"Bearbeiten")+'</button>';
 if(U.ge==g.id){
  h+='<div class="pn"><div class="cr">'+f("name","Name","text",esc(g.name))+f("target",r.hs?"Kaufpreis":"Zielbetrag","number",g.target)+f("have","Bereits gespart","number",g.have||0)+f("rate","Sparrate pro Monat","number",g.rate||"")+'</div><label>Zielmonat (optional)</label><input type="month" value="'+(g.date||"")+'" onchange="ug('+i+',\'date\',this.value)">';
  const t=x=>'<p class="s" style="color:var(--tx);margin:10px 0 0">'+x+'</p>';
  if(r.hs&&P>0){
   const ek=P*.2,cost=hcost(P,ek),hv=have/.2;
   h+=t("Eigenkapital: mindestens "+F(ek)+" (20 % vom Kaufpreis), davon "+F(P*.1)+" aus eigenen Mitteln (Ersparnisse, Säule 3a), nicht aus der Pensionskasse. Die Hypothek beträgt dann rund "+F(P-ek)+".");
   h+=t("Tragbarkeit: Die Bank rechnet mit etwa "+F(cost)+" pro Jahr (5 % Zins, 1 % Unterhalt, Amortisation der 2. Hypothek in 15 Jahren). Das darf höchstens ein Drittel des Bruttoeinkommens sein, du brauchst also rund "+F(cost*3)+" pro Jahr."+(G>0?" Dein Bruttolohn von "+F(G)+" "+(cost<=G/3?"reicht dafür aus":"reicht dafür nicht aus")+" (Belastung "+Math.round(cost/G*100)+" %).":""));
   if(G>0&&have>0){let lo=0,up=hv;for(let k=0;k<40;k++){const m=(lo+up)/2;if(hcost(m,have)<=G/3)lo=m;else up=m}
    h+=t("Mit deinem Eigenkapital von "+F(have)+" und deinem Lohn wäre ein Kaufpreis bis rund "+F(Math.round(lo/1000)*1000)+" möglich, begrenzt durch "+(lo>=hv-1?"das Eigenkapital":"die Tragbarkeit")+".")}
   h+=t("Kaufnebenkosten (Notar, Grundbuch, je nach Kanton) kommen noch dazu. Jede Bank rechnet im Detail anders, das ist keine Finanzierungsberatung.")}
  h+='<button class="btn ghost dng" onclick="dg('+i+')">Sparziel löschen</button></div>'}
 return h+'</div>'}
function tGoals(){
 const c=calc();let tot=0,sh=0,sn=0;
 D.goals.forEach(g=>{const r=gc(g);if(r.left>0)tot+=r.r>0?r.r:(r.req||0);sh+=Math.min(g.have||0,r.need);sn+=r.need});
 let h=ph("Sparziele");
 if(D.goals.length)h+='<div class="card"><h2>Deine Sparziele</h2><b class="big2">'+F(sh)+'</b><p class="s">von '+F(sn)+' gespart ('+(sn>0?Math.round(sh/sn*100):0)+' %)</p><div class="pg"><i style="width:'+(sn>0?Math.min(100,sh/sn*100):0).toFixed(1)+'%"></i></div><p class="s" style="margin:8px 0 0">Frei zum Sparen: '+F(c.free)+' pro Monat. Deine Ziele brauchen zusammen '+F(tot)+' pro Monat'+(tot>Math.max(c.free,0)?', das ist mehr, als du frei sparen kannst.':'.')+'</p></div>';
 h+=D.goals.map(gcard).join("");
 if(!U.ga&&D.goals.length)return h+'<button class="btn" onclick="U.ga=1;R()">+ Neues Sparziel</button>';
 return h+'<div class="card"><h2>Neues Sparziel</h2><p class="s">Auch kleine Ziele wie Möbel, Ferien oder eine Reise. Mit einem Zielmonat rechnet die App aus, wie viel du pro Monat sparen musst.</p><label>Name</label><input id="gn" placeholder="z. B. Eigenheim"><div class="cr"><div><label>Art</label><select id="gt">'+Object.keys(GT).map(k=>'<option value="'+k+'">'+GT[k]+'</option>').join("")+'</select></div><div><label>Zielbetrag / Kaufpreis</label><input id="ga" type="number" inputmode="decimal"></div><div><label>Zielmonat (optional)</label><input id="gm" type="month" min="'+curK()+'"></div></div><button class="btn" onclick="ag()">Sparziel hinzufügen</button>'+(D.goals.length?'<button class="lk" onclick="U.ga=0;R()">Abbrechen</button>':'')+'</div>'}

/* ===== Mehr, Einstellungen, Navigation ===== */
function setCar(on){
 if(on&&D.car.off){D.items=D.items.concat(D.carStash);D.carStash=[];D.car.off=0}
 else if(!on&&!D.car.off){D.carStash=D.items.filter(x=>x.cat=="Auto");D.items=D.items.filter(x=>x.cat!="Auto");D.car.off=1}
 sv();R()}
function carSw(){return'<div class="card"><div class="rw" style="border:0;padding:0"><input type="checkbox" '+(carOn()?"checked":"")+' onchange="setCar(this.checked?1:0)" id="hc"><div><label for="hc" style="margin:0;color:var(--tx);font-size:15px">Ich besitze ein Auto</label><small>Ausgeschaltet verschwinden Auto-Kosten, Tipps und der Kilometerpreis aus der Rechnung. Deine Eingaben bleiben gespeichert.</small></div></div></div>'}
function setTheme(t){TH=t;try{localStorage.setItem("fp_theme",TH)}catch(e){}applyTheme();R()}
function konto(){
 return'<div class="card"><h2>Konto</h2><p class="s">Angemeldet als '+esc(auth.currentUser?auth.currentUser.email:"")+'. Deine Daten werden mit allen Geräten synchronisiert.</p><button class="btn ghost" onclick="auth.signOut()">Abmelden</button><button class="btn ghost dng" onclick="wipe()">Alle Einträge löschen und leer starten</button></div>'}
function tSet(){
 const th=(v,l)=>'<button class="'+(TH==v?"on":"")+'" onclick="setTheme(\''+v+'\')">'+l+'</button>';
 return'<div class="card"><h2>Darstellung</h2><div class="seg">'+th("auto","Automatisch")+th("light","Hell")+th("dark","Dunkel")+'</div><label>Währung</label><select onchange="D.cur=this.value;sv();R()">'+["CHF","EUR","USD","GBP"].map(c=>'<option'+(D.cur==c?" selected":"")+'>'+c+'</option>').join("")+'</select></div>'+(!D.started?wform(1):(U.sc?wform(2):'<div class="card"><h2>Startvermögen</h2><div class="lg"><span>Beginn der Aufzeichnung</span><b>'+ML(D.start)+'</b></div><button class="btn ghost" onclick="U.sc=1;R()">Startvermögen bearbeiten</button></div>'))+carSw()+konto()}
function tMore(){
 const t=new Date(),L=due(t.getFullYear(),t.getMonth()).filter(l=>!l.ok).length,n=tipsList().filter(x=>x[0]!="good").length;
 const r=(p,a,s)=>'<button class="lr" onclick="tab(\''+p+'\')"><span><b>'+a+'</b><small>'+s+'</small></span><i>›</i></button>';
 return r("chk","Checkliste",L?L+" Zahlungen offen in diesem Monat":"Zahlungen abhaken und im Kalender speichern")+r("tip","Tipps",n?n+" Hinweise zum Sparen":"Sparpotenzial und Richtwerte")+r("imp","CSV-Import","Kontoauszug einlesen und einsortieren")+r("set","Einstellungen","Startvermögen, Darstellung, Auto, Konto")}
const IC={home:"M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",bud:"M3 7h15a3 3 0 0 1 3 3v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l11-4v4M16 14h2",ist:"M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",goal:"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 12h.01",wea:"M3 17l6-6 4 4 8-8M15 7h6v6",more:"M5 12h.01M12 12h.01M19 12h.01"};
const NAV=[["home","Start"],["ist","Ausgaben"],["wea","Vermögen"],["goal","Ziele"],["more","Mehr"]];
/* ===== CSV-Import: Kontoauszug lesen und einsortieren (alles lokal im Browser) ===== */
const BR=[
 ["skip","Übertrag",/übertrag|eigenübertrag|umbuchung|kontoübertrag|zwischen eigenen|sparkonto|privatkonto|eigenes konto/i],
 ["skip","Kreditkarte (separat importieren)",/kreditkarte|cembra|viseca|swisscard|cornercard|abrechnung (visa|mastercard)|visa.*abrechnung|mastercard.*abrechnung|card.*statement/i],
 ["skip","Vorsorge / Anlage (im Budget)",/säule ?3|saule ?3|\b3a\b|viac|finpension|frankly|tellco|pensionskasse|vorsorge|saxo|swissquote|interactive brokers|trade republic|degiro|yuh\b|selma|descartes|wertschriften|\betf\b|depot/i],
 ["skip","Steuern (im Budget geschätzt)",/steueramt|gemeindesteuer|staatssteuer|bundessteuer|kantonale steuer|steuerverwaltung|\bestv\b|quellensteuer|(?<!auto)steuer(?!n?\s*(auto))/i],
 ["Auto","",/strassenverkehr|autosteuer|motorfahrzeug|tankstelle|\bshell\b|\bbp\b|avia\b|agrola|migrol\b|socar|esso\b|tamoil|benzin|garage|amag|pneu|parkhaus|parking|parkingpay|vignette|mobility|carvolution|emil frey/i],
 ["Lebensmittel","",/migros|coop(?! pronto)|denner|aldi|lidl|volg\b|\bspar\b|manor food|landi|bäckerei|baeckerei|metzgerei|käserei|hofladen|too good to go|farmy|brezelkönig|migrolino|coop pronto|k kiosk|\bkiosk\b|lebensmittel|\bavec\b/i],
 ["Restaurant","",/restaurant|resto\b|pizz|burger|mcdonald|kebab|sushi|starbucks|café|cafe\b|\bbar\b|take.?away|uber ?eats|just ?eat|smood|domino|subway|bistro|brasserie|imbiss|gasthof|wirtshaus|vapiano|dean ?& ?david|kaffee|bakery|food/i],
 ["Abos","",/netflix|disney|spotify|deezer|apple\.com|itunes|apple music|google (play|one)|youtube|prime video|amazon prime|dazn|swisscom|sunrise|\bsalt\b|wingo|yallo|\bupc\b|init7|quickline|teleclub|blue tv|adobe|microsoft 365|dropbox|icloud|chatgpt|openai|anthropic|patreon|\bsbb\b.*(ga|abo)|\bga\b|halbtax|zvv.*abo/i],
 ["Wohnen","",/miete|mietzins|wohnung|nebenkosten|hausverwaltung|liegenschaft|immobilien|\bstrom\b|\bewz\b|\bewb\b|\bbkw\b|wasserversorgung|heizung|serafe|billag|haushaltsabgabe/i],
 ["Krankenkasse","",/krankenkasse|helsana|\bcss\b|sanitas|swica|concordia|visana|groupe mutuel|assura|\bkpt\b|sympany|atupri|\bokk\b|apotheke|pharma|amavita|sunstore|\barzt\b|praxis|zahnarzt|dentist|spital|klinik|physio|optik|fielmann/i],
 ["Versicherungen","",/versicherung|\baxa\b|mobiliar|allianz|baloise|helvetia|generali|vaudoise|swiss life|rechtsschutz|haftpflicht|hausrat|protekta|dextra|assista/i],
 ["Mitgliedschaften","",/fitness|\bgym\b|kieser|yoga|\bverein\b|\bsac\b|mitgliederbeitrag|mitgliedschaft|jahresbeitrag|\bclub\b/i],
 ["Ferien","",/hotel|booking\.com|airbnb|easyjet|edelweiss|ryanair|lufthansa|\bflug|reisebüro|\btui\b|hotelplan|kuoni|ferienwohnung|expedia|camping|europcar|\bsixt\b|hertz|\breka\b|flixbus|trainline/i],
 ["Kleider","",/h ?& ?m\b|zara|uniqlo|zalando|about you|\bc ?& ?a\b|pkz|jelmoli|globus|schuh|dosenbach|ochsner|\bbata\b|mango|primark|vero moda|blue tomato|tally weijl|bershka|stradivarius|\bnike\b|adidas|\bpuma\b/i],
 ["Möbel","",/ikea|micasa|conforama|interio|möbel|moebel|jysk|pfister|livique|fust\b|brack|digitec|galaxus|mediamarkt|media markt|hornbach|jumbo|\bobi\b|bauhaus|do it \+? ?garden/i],
 ["Freizeit","",/kino|cinema|pathé|pathe|theater|konzert|ticketcorner|eventfrog|museum|\bzoo\b|bowling|steam|playstation|nintendo|decathlon|sportxx|schwimmbad|therme|bergbahn|skigebiet|europa-park|orell|thalia|ex libris/i]
];
const LOHN=/lohn|salär|salaer|gehalt|salary|lohnzahlung|arbeitgeber/i;
const rkey=t=>{
 const k=String(t).toLowerCase().replace(/[0-9]+/g," ").replace(/[^a-zäöüéèàç& ]/g," ").replace(/\b(kartenzahlung|zahlung|debit|visa|mastercard|twint|lsv|ebill|dauerauftrag|gutschrift|belastung|vom|von|an|bei|am|ch|ag|gmbh|sa|sarl|kauf|online|einkauf|karte|maestro|postfinance|card|payment|pos|kontaktlos)\b/g," ").replace(/\s+/g," ").trim().split(" ").slice(0,3).join(" ");
 return k||String(t).toLowerCase().slice(0,14)};
function parseDate(s){
 s=String(s||"").trim();let m;
 if(m=s.match(/(\d{4})-(\d{2})-(\d{2})/))return m[1]+"-"+m[2]+"-"+m[3];
 if(m=s.match(/(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})/))return m[3]+"-"+String(m[2]).padStart(2,"0")+"-"+String(m[1]).padStart(2,"0");
 if(m=s.match(/(\d{1,2})[.\/](\d{1,2})[.\/](\d{2})\b/))return"20"+m[3]+"-"+String(m[2]).padStart(2,"0")+"-"+String(m[1]).padStart(2,"0");
 if(m=s.match(/^(\d{4})(\d{2})(\d{2})$/))return m[1]+"-"+m[2]+"-"+m[3];
 return null}
function parseAmt(s){
 if(s===undefined||s===null)return NaN;
 let t=String(s).trim(),neg=false;if(!t)return NaN;
 if(/^\(.*\)$/.test(t)){neg=true;t=t.slice(1,-1)}
 if(/-\s*$/.test(t)||/^[-−–]/.test(t))neg=true;
 t=t.replace(/[^\d.,]/g,"");if(!t)return NaN;
 const lc=t.lastIndexOf(","),ld=t.lastIndexOf(".");
 if(lc>=0&&ld>=0){const dec=lc>ld?",":".",th=dec==","?".":",";t=t.split(th).join("").replace(dec,".")}
 else if(lc>=0){const p=t.split(",");t=p.length==2&&p[1].length!=3?p[0]+"."+p[1]:p.join("")}
 else if(ld>=0){const p=t.split(".");if(p.length>2)t=p.join("")}
 const v=parseFloat(t);return isNaN(v)?NaN:(neg?-v:v)}
function csvParse(txt,sep){
 const rows=[];let row=[],f="",q=false;
 for(let i=0;i<txt.length;i++){const ch=txt[i];
  if(q){if(ch=='"'){if(txt[i+1]=='"'){f+='"';i++}else q=false}else f+=ch}
  else if(ch=='"'&&f==="")q=true;
  else if(ch==sep){row.push(f);f=""}
  else if(ch=="\n"||ch=="\r"){if(ch=="\r"&&txt[i+1]=="\n")i++;row.push(f);rows.push(row);row=[];f=""}
  else f+=ch}
 if(f!==""||row.length){row.push(f);rows.push(row)}
 return rows.filter(r=>r.some(c=>String(c).trim()!==""))}
function csvSep(txt){
 const L=txt.split(/\r?\n/).filter(l=>l.trim()).slice(0,15);let best=";",bn=-1;
 [";",",","\t"].forEach(s=>{const n=L.reduce((a,l)=>a+(l.split(s).length-1),0);if(n>bn){bn=n;best=s}});return best}
function impGuess(rows){
 const isD=c=>parseDate(c)!==null&&/\d/.test(c);
 let hi=-1;
 for(let i=0;i<Math.min(rows.length-1,40);i++){
  const c=rows[i],n=c.filter(x=>String(x).trim()).length;
  if(n>=3&&!c.some(isD)&&rows[i+1].some(isD)){hi=i;break}}
 const H=hi>=0?rows[hi].map(x=>String(x).trim()):[],data=rows.slice(hi+1),w=Math.max(...data.slice(0,30).map(r=>r.length),H.length,1);
 const hl=H.map(x=>x.toLowerCase()),find=(...re)=>{for(const r of re){const i=hl.findIndex(h=>r.test(h));if(i>=0)return i}return -1};
 let d=find(/buchungsdatum|booked|completed/,/datum|date/,/valuta/);
 if(d<0){for(let c=0;c<w;c++){if(data.slice(0,15).filter(r=>isD(r[c]||"")).length>=Math.min(3,data.length)){d=c;break}}}
 const db=find(/belastung|lastschrift|debit|soll|ausgang|withdrawal|paid out/),cr=find(/gutschrift|credit|haben|eingang|paid in/);
 let a=find(/^betrag|einzelbetrag|amount|umsatz|^wert/);
 let mode=db>=0&&cr>=0?"dc":"a";
 if(mode=="a"&&a<0){for(let c=0;c<w;c++){if(c==d)continue;if(data.slice(0,15).filter(r=>!isNaN(parseAmt(r[c]))&&/\d[.,]\d{2}\s*$|^\s*-?\d/.test(String(r[c]||""))).length>=Math.min(3,data.length)){a=c;break}}}
 const t=[];hl.forEach((h,i)=>{if(i!=d&&i!=a&&i!=db&&i!=cr&&/beschreibung|text|details|mitteilung|verwendung|avisierung|empfänger|empfaenger|name|label|description|merchant|referenz|reference/.test(h)&&!/saldo|balance|währung|currency/.test(h))t.push(i)});
 if(!t.length){for(let c=0;c<w;c++){if(c!=d&&c!=a&&c!=db&&c!=cr){const m=data.slice(0,15).filter(r=>String(r[c]||"").trim().length>6&&isNaN(parseAmt(r[c]))).length;if(m>=Math.min(3,data.length)){t.push(c);break}}}}
 return{hi,H,w,map:{d,t:t.slice(0,3),a,db,cr,mode}}}
function impBuild(){
 const I=U.imp,rows=I.rows0,g=I.guess,m=I.map,out=[],cnt={},seen=new Set();
 D.exp.forEach(e=>{if(e.h)seen.add(e.h)});D.oi.forEach(e=>{if(e.h)seen.add(e.h)});(D.ih||[]).forEach(h=>seen.add(h));
 const flip=I.flip?-1:1;
 rows.slice(g.hi+1).forEach(r=>{
  const d=m.d>=0?parseDate(r[m.d]):null;if(!d)return;
  let amt;
  if(m.mode=="dc"){const dv=parseAmt(r[m.db]),cv=parseAmt(r[m.cr]);if(isNaN(dv)&&isNaN(cv))return;amt=(isNaN(cv)?0:Math.abs(cv))-(isNaN(dv)?0:Math.abs(dv))}
  else{amt=parseAmt(r[m.a]);if(isNaN(amt))return}
  amt=Math.round(amt*flip*100)/100;if(!amt)return;
  const txt=[...new Set(m.t.map(i=>String(r[i]||"").replace(/\s+/g," ").trim()).filter(Boolean))].join(" · ")||"(ohne Text)";
  const base=d+"|"+amt+"|"+txt.toLowerCase(),n=cnt[base]=(cnt[base]||0)+1;
  let hh=5381;const hs=base+"|"+n;for(let i=0;i<hs.length;i++)hh=((hh<<5)+hh+hs.charCodeAt(i))|0;
  out.push({d,amt,txt:txt.slice(0,90),h:(hh>>>0).toString(36),dup:seen.has((hh>>>0).toString(36))})});
 out.sort((a,b)=>b.d.localeCompare(a.d));
 I.rows=out.slice(0,500);I.more=Math.max(out.length-500,0);I.rows.forEach(classify)}
function defItem(cat){
 const L=D.items.filter(x=>x.cat==cat),t=L.filter(x=>x.trk);
 if(t.length==1)return t[0].id;if(t.length>1){const n=t.find(x=>x.name==cat);return n?n.id:""}
 return L.length==1?L[0].id:""}
function matchItem(tl){
 let best=null,bl=0;
 D.items.forEach(x=>{if(SAV.includes(x.cat))return;
  String(x.name).toLowerCase().split(/[\s\/\-]+/).forEach(w=>{if(w.length>=5){const p=w.slice(0,Math.max(4,Math.min(w.length-1,7)));if(tl.includes(p)&&p.length>bl){best=x;bl=p.length}}})});
 return best}
function classify(r){
 r.why="";r.it="";r.sel="x";r.chg=0;r.ai=0;
 const tl=r.txt.toLowerCase(),key=rkey(r.txt),neg=r.amt<0,a=Math.abs(r.amt),mm=r.d.slice(0,7);
 if(r.dup){r.why="schon importiert";return}
 const L=D.cr&&D.cr[key];
 if(L){
  if(L.t=="x"){r.why="gelernt: ignorieren";return}
  if(!neg&&L.t=="i"){r.sel="i";r.why="gelernt";return}
  if(neg&&L.t=="e"&&CC[L.c]&&(L.c!="Auto"||carOn())){r.sel="e:"+L.c;r.it=L.i&&D.items.some(x=>x.id==L.i)?L.i:"";r.why="gelernt";return}}
 if(!neg){
  if(LOHN.test(tl)){r.why="Lohn (im Budget)";return}
  for(const b of BR)if(b[0]=="skip"&&b[2].test(tl)){r.why=b[1];return}
  r.sel="i";r.why="Einnahme";return}
 for(const b of BR)if(b[0]=="skip"&&b[2].test(tl)){r.why=b[1];return}
 const it=matchItem(tl);
 if(it&&!it.trk&&(it.freq!="y"||+it.mon==+mm.slice(5))&&Math.abs(a-it.amt)<=it.amt*.25+1&&!D.paid[pk(it.id,mm)]){r.sel="p:"+it.id;r.why="Fixkosten abhaken";return}
 if(it){r.sel="e:"+it.cat;r.it=it.id;r.why="Posten erkannt";return}
 for(const b of BR){if(b[0]=="skip")continue;if(b[2].test(tl)){let c=b[0];if(c=="Auto"&&!carOn())c="Sonstiges";r.sel="e:"+c;r.why="Regel";return}}
 r.sel="e:Sonstiges";r.why="unklar"}
function impOpts(r){
 if(r.amt>=0)return[["i","Einnahme (einmalig)"],["x","Ignorieren"]];
 const cs=allCats().filter(k=>!SAV.includes(k));if(!cs.includes("Sonstiges"))cs.push("Sonstiges");
 const pi=D.items.filter(x=>!SAV.includes(x.cat)&&!x.trk&&(x.freq!="y"||+x.mon==+r.d.slice(5,7))).map(x=>["p:"+x.id,"✓ Abhaken: "+x.name]);
 return cs.map(k=>["e:"+k,k]).concat(pi,[["x","Ignorieren"]])}
function impSet(i,v){const r=U.imp.rows[i];if(!r)return;r.sel=v;r.chg=1;r.ai=0;if(v[0]=="e"&&r.it&&(D.items.find(x=>x.id==r.it)||{}).cat!=v.slice(2))r.it="";impSum()}
function impSum(){
 const R=U.imp.rows,c={e:0,i:0,p:0,x:0,u:0,d:0};
 R.forEach(r=>{if(r.dup){c.d++;return}c[r.sel[0]=="e"?"e":r.sel[0]=="p"?"p":r.sel=="i"?"i":"x"]++;if(r.why=="unklar"&&r.sel=="e:Sonstiges"&&!r.chg)c.u++});
 const n=c.e+c.i+c.p,el=$("isum");
 if(el)el.innerHTML='<b>'+R.length+' Buchungen</b> · '+c.e+' Ausgaben · '+c.i+' Einnahmen · '+c.p+' abgehakt · '+c.x+' ignoriert'+(c.d?' · '+c.d+' schon importiert':'')+(c.u?' · <span class="neg">'+c.u+' unklar</span>':'');
 const b=$("iapply");if(b){b.textContent=n?n+" Buchungen übernehmen":"Nichts zu übernehmen";b.disabled=!n}}
function impFile(inp){
 const f=inp.files&&inp.files[0];if(!f)return;
 const rd=new FileReader();
 rd.onload=()=>{let txt;try{txt=new TextDecoder("utf-8",{fatal:true}).decode(rd.result)}catch(e){txt=new TextDecoder("windows-1252").decode(rd.result)}impLoad(txt,f.name)};
 rd.onerror=()=>toast("Datei konnte nicht gelesen werden.");
 rd.readAsArrayBuffer(f)}
function impLoad(txt,name){
 txt=String(txt).replace(/^﻿/,"");
 const rows=csvParse(txt,csvSep(txt)),g=impGuess(rows);
 U.imp={name:name||"Import.csv",rows0:rows,guess:g,map:Object.assign({},g.map),flip:0,learn:1,note:1,rows:[],more:0,aiOpen:0,busy:0};
 if(g.map.d<0||(g.map.a<0&&!(g.map.db>=0&&g.map.cr>=0))){U.imp.cols=1}
 impBuild();R();scrollTo(0,0);if(aiCfg().k&&aiCfg().auto)setTimeout(()=>impAI(),50)}
function impMap(k,v){const m=U.imp.map;v=+v;if(k=="t")m.t=v>=0?[v]:[];else if(k=="mode")m.mode=v?"dc":"a";else m[k]=v;impBuild();R()}
function impFlip(on){U.imp.flip=on?1:0;impBuild();R()}
function impReset(){U.imp=null;R()}
function ensureCat(cat){
 if(D.items.some(x=>x.cat==cat))return;
 D.items.push({id:"n"+Date.now()+cat.length,name:cat,cat,sub:"",amt:100,freq:"m",day:0,mon:1,bal:0,rate:5,trk:1,pv:"m",carry:0})}
function impApply(){
 const I=U.imp;if(!I)return;
 const ne={e:0,i:0,p:0,x:0},mons={};let k=0,added=false;
 I.rows.forEach(r=>{
  if(r.dup)return;k++;const s=r.sel,id=Date.now().toString(36)+"_"+k;
  const note=I.note?r.txt.slice(0,60):"";
  if(s[0]=="e"){const cat=s.slice(2);if(!D.items.some(x=>x.cat==cat))added=true;ensureCat(cat);
   const item=r.it&&(D.items.find(x=>x.id==r.it)||{}).cat==cat?r.it:defItem(cat);
   D.exp.push({id:"x"+id,d:r.d,cat,item,amt:Math.abs(r.amt),note,once:0,ded:1,h:r.h});ne.e++;mons[r.d.slice(0,7)]=1}
  else if(s[0]=="p"){D.paid[pk(s.slice(2),r.d.slice(0,7))]=true;ne.p++;mons[r.d.slice(0,7)]=1}
  else if(s=="i"){D.oi.push({id:"o"+id,d:r.d,amt:Math.abs(r.amt),note:note||"Einnahme",h:r.h});ne.i++;mons[r.d.slice(0,7)]=1}
  else ne.x++;
  if(s[0]!="e"&&s[0]!="i")D.ih.push(r.h);
  else if(false)0;
  if(I.learn&&(r.chg||r.ai)){const key=rkey(r.txt);if(key){D.cr[key]=s[0]=="e"?{t:"e",c:s.slice(2),i:r.it&&(D.items.find(x=>x.id==r.it)||{}).cat==s.slice(2)?r.it:""}:s=="i"?{t:"i"}:s[0]=="x"?{t:"x"}:D.cr[key]}}});
 if(D.ih.length>4000)D.ih=D.ih.slice(-4000);
 const ms=Object.keys(mons).sort(),last=ms.length?ms[ms.length-1]:curK();
 U.imp=null;if(last<=curK())U.im=last;U.tab="ist";U.as="m";sv();R();scrollTo(0,0);
 toast(ne.e+" Ausgaben, "+ne.i+" Einnahmen und "+ne.p+" Fixkosten übernommen."+(added?" «Sonstiges» wurde als Budgetposten (CHF 100) angelegt.":""))}

/* ===== KI-Hilfe (optional, eigener Schlüssel, nur auf diesem Gerät gespeichert) ===== */
function aiCfg(){let c={p:"gemini",k:"",m:"",auto:0,all:0};try{c=Object.assign(c,JSON.parse(localStorage.getItem("fp_ai")||"{}"))}catch(e){}if(!c.m)c.m=c.p=="claude"?"claude-haiku-5-5":"gemini-2.5-flash";return c}
function aiSave(k,v){const c=aiCfg();c[k]=v;if(k=="p")c.m="";try{localStorage.setItem("fp_ai",JSON.stringify(c))}catch(e){}if(k=="p")R()}
const aiClean=t=>String(t).replace(/[A-Z]{2}\d{2}[A-Z0-9 ]{10,}/g," ").replace(/\d{5,}/g," ").replace(/\S+@\S+/g," ").replace(/\s+/g," ").trim().slice(0,80);
async function aiAsk(prompt,maxTok){
 const c=aiCfg();if(!c.k)throw new Error("Kein API-Schlüssel eingetragen.");
 if(c.p=="claude"){
  const res=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"content-type":"application/json","x-api-key":c.k,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},body:JSON.stringify({model:c.m,max_tokens:maxTok||2000,messages:[{role:"user",content:prompt}]})});
  const j=await res.json();if(!res.ok)throw new Error((j.error&&j.error.message)||("Fehler "+res.status));return j.content&&j.content[0]&&j.content[0].text}
 const res=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(c.m)+":generateContent",{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":c.k},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0,responseMimeType:"application/json"}})});
 const j=await res.json();if(!res.ok)throw new Error((j.error&&j.error.message)||("Fehler "+res.status));
 return j.candidates&&j.candidates[0]&&j.candidates[0].content&&j.candidates[0].content.parts&&j.candidates[0].content.parts[0].text}
function aiJSON(txt,arr){const m=String(txt||"").match(arr?/\[[\s\S]*\]/:/\{[\s\S]*\}/);if(!m)throw new Error("Unerwartete Antwort der KI.");return JSON.parse(m[0])}
async function impAI(all){
 const I=U.imp,c=aiCfg();if(!I)return;
 if(!c.k){toast("Trag zuerst deinen API-Schlüssel ein.");I.aiOpen=1;R();return}
 if(all===undefined)all=c.all;
 const cs=allCats().filter(k=>!SAV.includes(k));if(!cs.includes("Sonstiges"))cs.push("Sonstiges");
 const EX={},IN={};
 I.rows.forEach(r=>{if(r.dup||r.chg||r.ai)return;const k=rkey(r.txt);
  if(r.amt<0){if(r.why=="unklar"||(all&&r.why=="Regel"))(EX[k]=EX[k]||{t:aiClean(r.txt),rows:[]}).rows.push(r)}
  else if(all&&r.why=="Einnahme")(IN[k]=IN[k]||{t:aiClean(r.txt),rows:[]}).rows.push(r)});
 const LE=Object.values(EX).slice(0,150),LI=Object.values(IN).slice(0,50);
 if(!LE.length&&!LI.length){toast("Nichts zum Einsortieren übrig.");return}
 I.busy=1;R();let n=0,tot=LE.length+LI.length;
 try{
  for(let s=0;s<LE.length;s+=50){
   const L=LE.slice(s,s+50);
   const pr="Ordne jede Händlerbeschreibung aus einem Schweizer Kontoauszug genau einer Kategorie zu.\nErlaubte Kategorien: "+cs.join(", ")+".\nWenn du es nicht sicher weisst, wähle Sonstiges.\nAntworte nur mit einem JSON-Array in der Form [{\"i\":0,\"c\":\"Kategorie\"}] ohne weiteren Text.\nBeschreibungen:\n"+L.map((x,i)=>i+": "+x.t).join("\n");
   const A=aiJSON(await aiAsk(pr,2000),1);
   A.forEach(o=>{const x=L[+o.i];if(!x||!cs.includes(o.c))return;x.rows.forEach(r=>{r.sel="e:"+o.c;r.why="KI";r.ai=1;r.it=""});n++})}
  if(LI.length){
   const pr="Das sind Gutschriften auf einem Schweizer Privatkonto. Entscheide pro Eintrag: «Einnahme» (echtes Einkommen von aussen, z. B. Rückerstattung, Verkauf, Geschenk, Zinsen) oder «Ignorieren» (Lohn, Übertrag zwischen eigenen Konten, Kreditkarten- oder Depotbuchung, interne Umbuchung).\nAntworte nur mit einem JSON-Array in der Form [{\"i\":0,\"c\":\"Einnahme\"}] ohne weiteren Text.\nBeschreibungen:\n"+LI.map((x,i)=>i+": "+x.t).join("\n");
   const A=aiJSON(await aiAsk(pr,1500),1);
   A.forEach(o=>{const x=LI[+o.i];if(!x||(o.c!="Einnahme"&&o.c!="Ignorieren"))return;x.rows.forEach(r=>{r.sel=o.c=="Einnahme"?"i":"x";r.why=o.c=="Einnahme"?"KI":"KI: kein Einkommen";r.ai=1});n++})}
  if(U.imp!==I)return;
  I.busy=0;R();toast("KI hat "+n+" von "+tot+" Händlern einsortiert. Bitte kurz prüfen.")}
 catch(e){if(U.imp===I){I.busy=0;R()}toast("KI-Fehler: "+String(e.message||e).slice(0,120))}}

/* ===== Import-Seite ===== */
function aiCard(open,tog){
 const c=aiCfg();
 return'<div class="card"><div class="ch"><div><span class="lb">Optional</span><b class="big3" style="font-size:18px">KI-Hilfe</b></div>'+(tog?'<button class="lk2" onclick="'+tog+';R()">'+(open?"Schliessen":"Einstellen")+'</button>':'')+'</div>'
  +(open?'<p class="s" style="margin-top:8px">Die KI ordnet Buchungen ein und schätzt dein Portfolio ein. Bei Buchungen gehen nur Händlernamen hinaus, ohne Betrag, Datum, IBAN oder Kartennummer. Beim Portfolio gehen Namen, ISIN und prozentuale Anteile hinaus, ohne Beträge. Den Schlüssel speichert die App nur auf diesem Gerät, nicht in der Cloud.</p><label>Anbieter</label><select onchange="aiSave(\'p\',this.value)"><option value="gemini"'+(c.p=="gemini"?" selected":"")+'>Google Gemini (kostenloser Zugang möglich)</option><option value="claude"'+(c.p=="claude"?" selected":"")+'>Anthropic Claude (kostet wenige Rappen)</option></select><label>API-Schlüssel</label><input type="password" autocomplete="off" value="'+esc(c.k)+'" onchange="aiSave(\'k\',this.value.trim())" placeholder="Schlüssel einfügen"><label>Modell</label><input value="'+esc(c.m)+'" onchange="aiSave(\'m\',this.value.trim())"><label class="ck"><input type="checkbox" '+(c.auto?"checked":"")+' onchange="aiSave(\'auto\',this.checked?1:0)"> Beim Import automatisch einsetzen</label><label class="ck"><input type="checkbox" '+(c.all?"checked":"")+' onchange="aiSave(\'all\',this.checked?1:0)"> Alle Buchungen prüfen lassen, nicht nur unklare</label><p class="s" style="margin:10px 0 0">'+(c.p=="gemini"?"Beim kostenlosen Gemini-Zugang darf Google die gesendeten Texte laut seinen Bedingungen unter Umständen zur Produktverbesserung nutzen. Prüfe die aktuellen Bedingungen. Den Schlüssel erstellst du in Google AI Studio.":"Die Abrechnung läuft über dein Konto bei Anthropic. Den Schlüssel erstellst du in der Anthropic Console.")+'</p>':'<p class="s" style="margin:6px 0 0">'+(c.k?"Eingerichtet: "+(c.p=="claude"?"Claude":"Gemini")+(c.auto?", automatisch beim Import":""):"Noch nicht eingerichtet. Ohne KI nutzt die App ihre eigenen Regeln und lernt aus deinen Korrekturen.")+'</p>')+'</div>'}
function impRow(r,i){
 const o=impOpts(r),cur=r.sel,skip=r.dup||cur=="x",unk=r.why=="unklar"&&!r.chg&&cur=="e:Sonstiges";
 return'<div class="ir'+(skip?" sk":"")+(unk?" un":"")+'"><div class="ir1"><span class="ird">'+r.d.slice(8)+'.'+r.d.slice(5,7)+'.</span><span class="irt">'+esc(r.txt)+'</span><b class="'+(r.amt<0?"":"pos")+'">'+(r.amt<0?"−":"+")+Fd(Math.abs(r.amt))+'</b></div>'
  +(r.dup?'<div class="ir2"><em>schon importiert</em></div>':'<div class="ir2"><select onchange="impSet('+i+',this.value)">'+o.map(x=>'<option value="'+x[0]+'"'+(x[0]==cur?" selected":"")+'>'+esc(x[1])+'</option>').join("")+'</select>'+(r.why&&r.why!="Regel"?'<em>'+esc(r.why)+'</em>':'')+'</div>')+'</div>'}
function tImp(){
 const I=U.imp;
 let h=ph("CSV-Import");
 if(!I)return h+'<div class="card"><h2>Kontoauszug einlesen</h2><p class="s">Lade die CSV-Datei aus deinem E-Banking (Konto oder Kreditkarte). Die Datei wird nur in deinem Browser gelesen und nirgends hochgeladen. Die App erkennt die Spalten selbst, sortiert die Buchungen ein und zeigt dir alles zur Kontrolle, bevor etwas gespeichert wird.</p><label class="btn fl">CSV-Datei auswählen<input type="file" accept=".csv,.txt,text/csv,text/plain" onchange="impFile(this)"></label><p class="s" style="margin:12px 0 0">Gespeichert werden nur die Buchungen, die du übernimmst (Datum, Betrag, Kurztext), so wie bei manuell erfassten Ausgaben. Schon importierte Buchungen erkennt die App und überspringt sie.</p></div>'+aiCard(1,null);
 const g=I.guess,m=I.map,hdr=g.H.length?g.H:Array.from({length:g.w},(_,i)=>"Spalte "+(i+1));
 const sel=(k,v,none)=>'<select onchange="impMap(\''+k+'\',this.value)">'+(none?'<option value="-1">–</option>':'')+hdr.map((x,i)=>'<option value="'+i+'"'+(i==v?" selected":"")+'>'+esc(x||("Spalte "+(i+1)))+'</option>').join("")+'</select>';
 h+='<div class="card"><div class="ch"><div><span class="lb">Datei</span><b class="big3" style="font-size:17px">'+esc(I.name)+'</b></div><button class="lk2" onclick="U.imp.cols='+(I.cols?0:1)+';R()">'+(I.cols?"Schliessen":"Spalten")+'</button></div>';
 if(I.cols)h+='<p class="s" style="margin-top:8px">Stimmen die Spalten nicht, wähle sie hier selbst.</p><label>Datum</label>'+sel("d",m.d)+'<label>Text</label>'+sel("t",m.t.length?m.t[0]:-1,1)+'<label>Betrag</label><div class="seg"><button class="'+(m.mode=="a"?"on":"")+'" onclick="impMap(\'mode\',0)">Ein Betrag</button><button class="'+(m.mode=="dc"?"on":"")+'" onclick="impMap(\'mode\',1)">Belastung und Gutschrift</button></div>'+(m.mode=="dc"?'<label>Belastung</label>'+sel("db",m.db,1)+'<label>Gutschrift</label>'+sel("cr",m.cr,1):'<label>Betrag</label>'+sel("a",m.a,1));
 h+='<label class="ck"><input type="checkbox" '+(I.flip?"checked":"")+' onchange="impFlip(this.checked)"> Vorzeichen umkehren (Ausgaben sind positiv, z. B. bei Kreditkarten)</label><label class="ck"><input type="checkbox" '+(I.note?"checked":"")+' onchange="U.imp.note=this.checked?1:0"> Kurztext zur Buchung speichern</label><label class="ck"><input type="checkbox" '+(I.learn?"checked":"")+' onchange="U.imp.learn=this.checked?1:0"> Meine Zuordnungen fürs nächste Mal merken</label></div>';
 if(!I.rows.length)return h+'<div class="card"><p class="s" style="margin:0">Es konnten keine Buchungen gelesen werden. Prüfe oben unter «Spalten» die Zuordnung von Datum und Betrag.</p><button class="btn ghost" onclick="impReset()">Andere Datei wählen</button></div>';
 h+=aiCard(I.aiOpen,"U.imp.aiOpen="+(I.aiOpen?0:1));
 const cf=aiCfg(),unk=I.rows.some(r=>!r.dup&&r.why=="unklar"&&!r.chg&&r.sel=="e:Sonstiges"),el=cf.all&&I.rows.some(r=>!r.dup&&!r.chg&&!r.ai&&(r.why=="Regel"||r.why=="Einnahme"));
 if(unk||el)h+='<button class="btn ghost" '+(I.busy?"disabled":"")+' onclick="impAI()">'+(I.busy?"KI arbeitet …":(cf.all?"Alle Buchungen mit KI prüfen":"Unklare Buchungen mit KI einsortieren"))+'</button>';
 h+='<div class="card isum" id="isum"></div>';
 const ord=I.rows.map((r,i)=>({r,i})).sort((a,b)=>{const w=x=>x.r.dup||x.r.sel=="x"?2:(x.r.why=="unklar"&&!x.r.chg&&x.r.sel=="e:Sonstiges"?0:1);return w(a)-w(b)||b.r.d.localeCompare(a.r.d)});
 h+='<div class="card irs">'+ord.map(p=>impRow(p.r,p.i)).join("")+(I.more?'<p class="s" style="margin:10px 0 0">Es werden die neuesten 500 Buchungen gezeigt. Importiere den Rest in einem zweiten Durchgang.</p>':'')+'</div>';
 h+='<button class="btn" id="iapply" onclick="impApply()"></button><button class="lk" onclick="impReset()">Abbrechen</button>';
 return h}

/* ===== Portfolio: Upload, Analyse (Klumpenrisiko) und Performance ===== */
const PCL=["Aktien","Anleihen","Immobilien","Rohstoffe","Krypto","Cash"],PRG=["Welt","USA","Europa","Schweiz","Schwellenländer","Asien","Japan","Gemischt","Unklar"],PTY=["Fonds / ETF","Einzeltitel"];
const PCC={Aktien:"#3b82f6",Anleihen:"#10b981",Immobilien:"#f59e0b",Rohstoffe:"#eab308",Krypto:"#ec4899",Cash:"#94a3b8"};
const PRC={Welt:"#3b82f6",USA:"#ef4444",Europa:"#10b981",Schweiz:"#f59e0b",Schwellenländer:"#8b5cf6",Asien:"#06b6d4",Japan:"#ec4899",Gemischt:"#94a3b8",Unklar:"#cbd5e1"};
function pfClass(n){n=n.toLowerCase();
 if(/cash|geldmarkt|money market|liquidit|kontoguthaben|sparkonto/.test(n))return"Cash";
 if(/bitcoin|crypto|krypto|ethereum|\bbtc\b|\beth\b/.test(n))return"Krypto";
 if(/\bgold\b|silber|silver|rohstoff|commodit|platin/.test(n))return"Rohstoffe";
 if(/immobilien|real estate|\breit\b|property/.test(n))return"Immobilien";
 if(/anleihe|\bbonds?\b|treasury|obligation|fixed income|aggregate|\bgovt?\b|corporate/.test(n))return"Anleihen";
 return"Aktien"}
function pfRegion(n){n=n.toLowerCase();
 if(/emerging|schwellenl|\bem\b|iemi|\bimi\b/.test(n))return"Schwellenländer";
 if(/japan|nikkei|topix/.test(n))return"Japan";
 if(/\basia|asien|pacific|china|india|indien|korea|taiwan/.test(n))return"Asien";
 if(/s&p ?500|\bsp500\b|\busa\b|u\.s\.|\bus\b|nasdaq|north america|russell|dow jones|\bnyse\b/.test(n))return"USA";
 if(/switzerland|schweiz|\bsmi\b|\bswiss\b|\bspi\b|\bsli\b/.test(n))return"Schweiz";
 if(/europe|europa|stoxx|\bdax\b|ftse 100|\beuro\b|eurozone/.test(n))return"Europa";
 if(/world|welt|acwi|global|all.?country/.test(n))return"Welt";
 return"Unklar"}
const pfType=(n,isin)=>/etf|ucits|ishares|vanguard|xtrackers|spdr|amundi|lyxor|invesco|vaneck|wisdomtree|swisscanto|\bindex\b|fonds|\bfund|\bacc\b|\bdist\b|\bdis\b|\bcap\b|global|world|welt|aktien|equit|\bbonds?\b|anleihe|portfolio|strateg|viac|finpension|frankly|csif|csg|pictet|vontobel|credit suisse|\bubs\b|\bsicav\b|\bsif\b/i.test(n)||/^(IE|LU)/.test(isin||"")?"Fonds / ETF":"Einzeltitel";
const pfUS=(k,r)=>k=="Aktien"?(r=="USA"?100:r=="Welt"?65:0):0;
const ISINRE=/\b[A-Z]{2}[A-Z0-9]{9}\d\b/;
function pfGuess(rows){
 const KW=/name|instrument|bezeichnung|titel|isin|symbol|anzahl|stück|stueck|quantity|menge|bestand|kurs|preis|price|wert|value|währung|currency|cost|einstand|kaufpreis|valor/i;
 let hi=-1,bs=1;
 for(let i=0;i<Math.min(rows.length-1,40);i++){const c=rows[i],m=c.filter(x=>KW.test(String(x))).length,n=c.filter(x=>String(x).trim()).length;if(n>=3&&m>bs){bs=m;hi=i}}
 const H=hi>=0?rows[hi].map(x=>String(x).trim()):[],hl=H.map(x=>x.toLowerCase());
 const find=(re,ex)=>hl.findIndex(h=>re.test(h)&&!(ex&&ex.test(h)));
 const CW=/einstand|kauf|anschaff|cost|invest|buchwert|book|durchschn|avg|average|einkauf|purchase|open/;
 const m={
  n:find(/^(name|instrument|bezeichnung|titel|produkt|wertschrift|security|description|beschreibung|anlage|fonds)\b/)>=0?find(/^(name|instrument|bezeichnung|titel|produkt|wertschrift|security|description|beschreibung|anlage|fonds)\b/):find(/name|instrument|bezeichnung|titel|produkt|security/,/symbol|währung|currency/),
  isin:find(/isin/),
  q:find(/anzahl|stück|stueck|quantity|qty|menge|bestand|units|^position$/),
  p:find(/(^|\s)(kurs|preis|price|schlusskurs|last)\b/,CW),
  v:-1,c:find(/einstandswert|kaufwert|anschaffungswert|investiert|invested|cost basis|total cost|book ?value|buchwert|anschaffung/),
  cp:find(/durchschn|avg|average|einstandskurs|einstandspreis|open price|purchase price|kaufkurs|einkaufspreis/),
  cur:find(/währung|currency|ccy|^whg/),pl:find(/gewinn|verlust|p&l|pnl|profit|unrealized|g\/v/)};
 const vs=[/marktwert.*chf|wert.*chf|value.*chf|chf.*(wert|value)/,/market ?value|marktwert|valuation|total value/,/^wert\b|^value\b|^betrag/,/wert|value/];
 for(const re of vs){const i=find(re,CW);if(i>=0&&i!=m.c&&i!=m.pl){m.v=i;break}}
 if(m.c<0)m.c=find(/einstand|cost|kaufpreis/,/kurs|price|preis|avg/);
 return{hi,H,w:Math.max(...rows.slice(0,30).map(r=>r.length),H.length,1),map:m}}
function pfBuild(){
 const I=U.pfi,m=I.map,g=I.guess,out=[],old=(D.pf&&D.pf.rows)||[];
 rowsLoop:for(const r of I.rows0.slice(g.hi+1)){
  const n=m.n>=0?String(r[m.n]||"").replace(/\s+/g," ").trim():"";if(!n)continue;
  if(/^(total|summe|gesamt|subtotal|zwischensumme|saldo)\b/i.test(n))continue;
  const q=m.q>=0?parseAmt(r[m.q]):NaN,p=m.p>=0?parseAmt(r[m.p]):NaN;
  let v=m.v>=0?parseAmt(r[m.v]):NaN;if(isNaN(v)&&!isNaN(q)&&!isNaN(p))v=q*p;
  if(isNaN(v)||v<=0)continue;
  let c=m.c>=0?parseAmt(r[m.c]):NaN;
  if(isNaN(c)&&m.cp>=0&&!isNaN(q)){const cp=parseAmt(r[m.cp]);if(!isNaN(cp))c=q*cp}
  if(isNaN(c)&&m.pl>=0){const pl=parseAmt(r[m.pl]);if(!isNaN(pl))c=v-pl}
  if(!(c>0))c=null;
  let isin=m.isin>=0?(String(r[m.isin]||"").match(ISINRE)||[""])[0]:"";if(!isin){for(const x of r){const t=String(x).match(ISINRE);if(t){isin=t[0];break}}}
  const cur=m.cur>=0?String(r[m.cur]||"").trim().toUpperCase().slice(0,3):"";
  const k=pfClass(n),rg=pfRegion(n),row={n:n.slice(0,80),isin,cur,v:Math.round(v*100)/100,c:c===null?null:Math.round(c*100)/100,k,r:rg,t:pfType(n,isin),us:pfUS(k,rg)};
  const o=old.find(x=>(isin&&x.isin==isin)||x.n==row.n);
  if(o){if(o.man){row.k=o.k;row.r=o.r;row.t=o.t;row.us=o.us;row.man=1}if(o.ter!=null){row.ter=o.ter;if(o.terAi)row.terAi=1}if(row.c===null&&o.c>0&&o.cm)row.c=o.c,row.cm=1}
  out.push(row);if(out.length>=200)break}
 out.sort((a,b)=>b.v-a.v);I.rows=out;
 I.cur=[...new Set(out.map(x=>x.cur).filter(Boolean))]}
function pfFile(inp){
 const f=inp.files&&inp.files[0];if(!f)return;
 const rd=new FileReader();
 rd.onload=()=>{let txt;try{txt=new TextDecoder("utf-8",{fatal:true}).decode(rd.result)}catch(e){txt=new TextDecoder("windows-1252").decode(rd.result)}pfLoad(txt,f.name)};
 rd.onerror=()=>toast("Datei konnte nicht gelesen werden.");
 rd.readAsArrayBuffer(f);inp.value=""}
function pfLoad(txt,name){
 txt=String(txt).replace(/^﻿/,"");
 const rows=csvParse(txt,csvSep(txt)),g=pfGuess(rows);
 U.ws="pf";U.tab="wea";U.pfi={name:name||"Portfolio.csv",rows0:rows,guess:g,map:Object.assign({},g.map),rows:[],cols:g.map.n<0||g.map.v<0,cur:[]};
 pfBuild();R();scrollTo(0,0)}
function pfMap(k,v){U.pfi.map[k]=+v;pfBuild();R()}
function pfCancel(){U.pfi=null;R()}
function pfApply(){
 const I=U.pfi;if(!I||!I.rows.length)return;
 const ai=D.pf&&D.pf.ai;
 D.pf={d:ymd(new Date()),name:I.name,rows:I.rows};if(ai)D.pf.ai=ai;
 const a=pfAn(),s={d:D.pf.d,v:Math.round(a.V),c:Math.round(a.kc),g:Math.round(a.kv-a.kc),f:a.cover==1?1:0};
 D.pfh=(D.pfh||[]).filter(x=>x.d!=s.d);D.pfh.push(s);D.pfh.sort((x,y)=>x.d.localeCompare(y.d));if(D.pfh.length>240)D.pfh=D.pfh.slice(-240);
 U.pfi=null;sv();R();scrollTo(0,0);toast("Portfolio gespeichert: "+I.rows.length+" Positionen.")}
function pfDel(){if(!confirm("Portfolio und Verlauf löschen?"))return;D.pf=null;D.pfh=[];sv();R();toast("Portfolio gelöscht.")}

/* ----- Analyse ----- */
const pct=x=>(Math.round(x*10)/10).toFixed(1)+" %";
function pfAn(){
 const R0=(D.pf&&D.pf.rows)||[],V=R0.reduce((s,x)=>s+x.v,0)||0,cl={},rg={};let eq=0,us=0,kv=0,kc=0,nc=0,ter=0,tv=0,nonChf=0,curV=0;
 R0.forEach(x=>{cl[x.k]=(cl[x.k]||0)+x.v;
  if(x.k=="Aktien"){eq+=x.v;rg[x.r]=(rg[x.r]||0)+x.v;us+=x.v*(x.us||0)/100}
  if(x.c>0){kv+=x.v;kc+=x.c;nc++}
  if(x.ter!=null){ter+=x.ter*x.v;tv+=x.v}
  if(x.cur){curV+=x.v;if(x.cur!="CHF")nonChf+=x.v}});
 const W=R0.map(x=>({x,w:V>0?x.v/V*100:0})),top=W.slice().sort((a,b)=>b.w-a.w);
 const wn=[],add=(l,t,x)=>wn.push([l,t,x]);
 const n=R0.length,dv=x=>x.k!="Aktien"||x.r=="Welt"||x.r=="Gemischt"||x.t=="Fonds / ETF"&&x.r=="Welt";
 if(n&&n<3)add("info","Wenige Positionen","Das Portfolio hat nur "+n+" Position"+(n==1?"":"en")+". Breit gestreute Fonds oder ETFs streuen das Risiko mit einer einzigen Position.");
 W.forEach(o=>{const x=o.x;if(x.k=="Aktien"&&x.t=="Einzeltitel"){if(o.w>20)add("bad","Klumpenrisiko: "+x.n,"Diese Einzelaktie macht "+pct(o.w)+" des Portfolios aus. Verliert sie stark, trifft es dein ganzes Vermögen spürbar.");else if(o.w>10)add("warn","Grosse Einzelposition: "+x.n,"Diese Einzelaktie macht "+pct(o.w)+" aus. Als Faustregel gelten über 5 bis 10 % in einem einzelnen Titel schon als Klumpen.")}});
 const t0=top[0];if(t0&&t0.w>50&&!(["Anleihen","Cash"].includes(t0.x.k)||t0.x.r=="Welt"||t0.x.r=="Gemischt")&&!wn.some(z=>z[1].includes(t0.x.n)))add("warn","Eine Position dominiert","«"+t0.x.n+"» macht "+pct(t0.w)+" aus und ist nicht weltweit gestreut.");
 if(eq>0){const u=us/eq*100;if(u>75)add("info","Starker USA-Schwerpunkt","Rund "+Math.round(u)+" % deiner Aktien liegen geschätzt in den USA. Ein Welt-ETF hat etwa 65 bis 70 %. Das ist eine grobe Schätzung aus den Namen.");
  if((rg.Schweiz||0)/eq*100>40)add("info","Hoher Heimatmarkt-Anteil","Über 40 % der Aktien sind Schweizer Titel. Die Schweiz ist nur ein kleiner Teil der Weltwirtschaft.");
  if((rg["Schwellenländer"]||0)/eq*100>20)add("info","Viel Schwellenländer","Mehr als 20 % der Aktien sind Schwellenländer. Das bringt Chancen, aber auch stärkere Schwankungen.");
  if((rg.Unklar||0)/eq*100>25)add("info","Region teils unklar","Bei "+pct((rg.Unklar||0)/eq*100)+" der Aktien konnte die App die Region nicht erkennen. Tippe auf Positionen und trage sie ein, dann wird die Analyse genauer.")}
 if(V>0){if((cl.Aktien||0)/V*100>90&&n>1)add("info","Reines Aktienportfolio","Über 90 % sind Aktien. Das passt zu langen Zeiträumen, kann aber in schlechten Jahren Verluste von 30 % oder mehr bedeuten.");
  if((cl.Krypto||0)/V*100>10)add("warn","Hoher Krypto-Anteil",pct((cl.Krypto||0)/V*100)+" in Krypto sind ein hohes Risiko, weil die Kurse extrem schwanken.");
  if((cl.Cash||0)/V*100>30)add("info","Viel Cash","Über 30 % liegen in Cash. Das ist sicher, verliert aber langfristig durch die Teuerung an Kaufkraft.");
  if((cl.Rohstoffe||0)/V*100>15)add("info","Viel Rohstoffe","Rohstoffe wie Gold bringen keine laufenden Erträge. Über 15 % sind eher viel.");
  if(curV>0&&nonChf/curV*100>70)add("info","Hohes Währungsrisiko","Rund "+Math.round(nonChf/curV*100)+" % der Positionen sind in Fremdwährung. Für dich als CHF-Anleger schwankt der Wert auch mit dem Wechselkurs.")}
 const wl=R0.filter(x=>x.k=="Aktien"&&x.r=="Welt"&&x.t=="Fonds / ETF"),us1=R0.filter(x=>x.k=="Aktien"&&x.r=="USA"&&x.t=="Fonds / ETF");
 if(wl.length>=2)add("info","Überschneidung bei Welt-ETFs","Du hältst "+wl.length+" Welt-ETFs. Sie enthalten weitgehend dieselben Firmen, die Streuung wird dadurch nicht grösser.");
 if(wl.length&&us1.length)add("info","Welt-ETF plus USA-Fonds","Ein Welt-ETF besteht schon zu etwa zwei Dritteln aus US-Firmen. Ein zusätzlicher USA-Fonds erhöht das Gewicht der grossen US-Konzerne weiter.");
 const tw=tv>0?ter/tv:null;if(tw!==null&&tw>.4)add("info","Kosten prüfen","Die gewichtete Gesamtkostenquote liegt bei etwa "+tw.toFixed(2)+" % pro Jahr. Breite Index-ETFs gibt es oft für 0,1 bis 0,3 %.");
 return{V,cl,rg,eq,us,kv,kc,nc,n,cover:n?nc/n:0,top,W,wn,ter:tw,tcov:n?R0.filter(x=>x.ter!=null).length/n:0,curs:curV>0?nonChf/curV*100:null}}
function pfHist(){const o={};(D.pfh||[]).forEach(s=>{o[s.d.slice(0,7)]=s});return Object.keys(o).sort().map(k=>({m:k,v:o[k].v}))}

/* ----- Position bearbeiten ----- */
function openPos(i){
 const x=D.pf&&D.pf.rows[i];if(!x)return;U.sh={t:"pos",i};
 const so=(L,v)=>L.map(k=>'<option'+(k==v?" selected":"")+'>'+k+'</option>').join("");
 sheet('<h2>'+esc(x.n)+'</h2><p class="s">'+Fd(x.v)+(x.isin?" · "+esc(x.isin):"")+'. Korrigiere hier, falls die App Klasse oder Region falsch erkannt hat.</p><div class="cr"><div><label>Klasse</label><select id="pp-k">'+so(PCL,x.k)+'</select></div><div><label>Region</label><select id="pp-r">'+so(PRG,x.r)+'</select></div><div><label>Art</label><select id="pp-t">'+so(PTY,x.t)+'</select></div><div><label>USA-Anteil %</label><input id="pp-u" type="number" inputmode="decimal" value="'+(x.us||0)+'"></div><div><label>Einstandswert</label><input id="pp-c" type="number" inputmode="decimal" value="'+(x.c>0?x.c:"")+'" placeholder="unbekannt"></div><div><label>Kosten (TER) %</label><input id="pp-e" type="number" step="0.01" inputmode="decimal" value="'+(x.ter!=null?x.ter:"")+'" placeholder="unbekannt"></div></div>'
  +'<button class="btn" onclick="pfSavePos('+i+')">Speichern</button><button class="btn ghost dng" onclick="pfDelPos('+i+')">Position entfernen</button><button class="lk" onclick="closeSh()">Abbrechen</button>')}
function pfSavePos(i){
 const x=D.pf&&D.pf.rows[i];if(!x)return;
 const n=id=>{const v=parseFloat(String($(id).value).replace(",","."));return isNaN(v)?null:v};
 x.k=$("pp-k").value;x.r=$("pp-r").value;x.t=$("pp-t").value;x.us=Math.max(0,Math.min(100,n("pp-u")||0));
 const c=n("pp-c");x.c=c>0?c:null;if(c>0)x.cm=1;else delete x.cm;
 const e=n("pp-e");if(e===null){delete x.ter;delete x.terAi}else{x.ter=Math.max(0,e);delete x.terAi}
 x.man=1;closeSh();sv();R();toast("Position gespeichert.")}
function pfDelPos(i){if(!D.pf||!confirm("Diese Position entfernen?"))return;D.pf.rows.splice(i,1);closeSh();sv();R()}

/* ----- KI-Einschätzung (optional) ----- */
async function pfAI(){
 const c=aiCfg();if(!D.pf||!D.pf.rows.length)return;
 if(!c.k){toast("Trag zuerst deinen API-Schlüssel ein.");U.pfAi=1;R();return}
 const a=pfAn(),L=a.W;
 const pr="Du bist ein sachlicher Analyst für das Portfolio eines Schweizer Privatanlegers (CHF). Unten stehen die Positionen mit ihrem prozentualen Anteil. Beträge sind absichtlich nicht angegeben.\n1) Ordne jede Position ein: k = Aktien, Anleihen, Immobilien, Rohstoffe, Krypto oder Cash; r = Welt, USA, Europa, Schweiz, Schwellenländer, Asien, Japan, Gemischt oder Unklar; t = «Fonds / ETF» oder «Einzeltitel»; us = geschätzter US-Anteil der Position in Prozent (0 bis 100, Zahl); ter = jährliche Gesamtkostenquote in Prozent, nur wenn du sie sicher kennst, sonst null.\n2) Schreibe im Feld text eine kurze Einschätzung auf Deutsch (höchstens 150 Wörter): Klumpenrisiken, Überschneidungen zwischen den Positionen, Währungs- und Regionenrisiko, Kosten. Nenne keine konkreten Kauf- oder Verkaufsempfehlungen und weise knapp darauf hin, dass es keine Anlageberatung ist.\nAntworte nur mit JSON in der Form {\"pos\":[{\"i\":0,\"k\":\"Aktien\",\"r\":\"Welt\",\"t\":\"Fonds / ETF\",\"us\":65,\"ter\":0.2}],\"text\":\"...\"}.\nPositionen:\n"+L.map((o,i)=>i+": "+aiClean(o.x.n)+(o.x.isin?" ("+o.x.isin+")":"")+" – "+o.w.toFixed(1)+" %").join("\n");
 U.pfBusy=1;R();
 try{
  const J=aiJSON(await aiAsk(pr,2500),0);let n=0;
  (J.pos||[]).forEach(o=>{const x=L[+o.i]&&L[+o.i].x;if(!x||x.man)return;
   if(PCL.includes(o.k))x.k=o.k;if(PRG.includes(o.r))x.r=o.r;if(PTY.includes(o.t))x.t=o.t;
   const u=parseFloat(o.us);x.us=x.k=="Aktien"&&!isNaN(u)?Math.max(0,Math.min(100,u)):0;
   const t=parseFloat(o.ter);if(x.ter==null&&!isNaN(t)&&t>=0&&t<=3){x.ter=t;x.terAi=1}n++});
  D.pf.ai={d:ymd(new Date()),text:String(J.text||"").slice(0,1800)};
  U.pfBusy=0;sv();R();toast("KI hat "+n+" Positionen eingeordnet. Bitte kurz prüfen.")}
 catch(e){U.pfBusy=0;R();toast("KI-Fehler: "+String(e.message||e).slice(0,120))}}

/* ----- Seiten ----- */
const pfBtn=(t,cls)=>'<label class="btn '+(cls||"")+' fl">'+t+'<input type="file" accept=".csv,.txt,text/csv,text/plain" onchange="pfFile(this)"></label>';
function pfPrev(){
 const I=U.pfi,g=I.guess,m=I.map,hdr=g.H.length?g.H:Array.from({length:g.w},(_,i)=>"Spalte "+(i+1));
 const sel=(k,none)=>'<select onchange="pfMap(\''+k+'\',this.value)">'+(none?'<option value="-1">–</option>':'')+hdr.map((x,i)=>'<option value="'+i+'"'+(i==m[k]?" selected":"")+'>'+esc(x||("Spalte "+(i+1)))+'</option>').join("")+'</select>';
 let h=ph("Portfolio")+'<div class="card"><div class="ch"><div><span class="lb">Datei</span><b class="big3" style="font-size:17px">'+esc(I.name)+'</b></div><button class="lk2" onclick="U.pfi.cols='+(I.cols?0:1)+';R()">'+(I.cols?"Schliessen":"Spalten")+'</button></div>';
 if(I.cols)h+='<p class="s" style="margin-top:8px">Stimmen die Spalten nicht, wähle sie hier selbst. Nötig sind Name und Wert.</p><label>Name</label>'+sel("n",1)+'<label>Wert (Marktwert)</label>'+sel("v",1)+'<label>Einstandswert (Kaufwert, für die Performance)</label>'+sel("c",1)+'<label>Anzahl</label>'+sel("q",1)+'<label>Kurs</label>'+sel("p",1)+'<label>ISIN</label>'+sel("isin",1)+'<label>Währung</label>'+sel("cur",1);
 h+='</div>';
 if(!I.rows.length)return h+'<div class="card"><p class="s" style="margin:0">Es konnten keine Positionen gelesen werden. Prüfe oben unter «Spalten», ob Name und Wert richtig zugeordnet sind.</p><button class="btn ghost" onclick="pfCancel()">Andere Datei wählen</button></div>';
 const V=I.rows.reduce((s,x)=>s+x.v,0),nc=I.rows.filter(x=>x.c>0).length;
 h+='<div class="card"><h2>'+I.rows.length+' Positionen · '+F(V)+'</h2>'+(I.cur.length>1?'<p class="s" style="margin:6px 0 0"><span class="neg">Achtung:</span> Die Datei enthält mehrere Währungen ('+I.cur.join(", ")+'). Die App rechnet nicht um. Nimm die Spalte mit dem Wert in '+esc(D.cur)+', sonst stimmen die Summen nicht.</p>':'')+(nc<I.rows.length?'<p class="s" style="margin:6px 0 0">'+(nc?"Für "+nc+" von "+I.rows.length+" Positionen ist ein Einstandswert vorhanden.":"Es ist kein Einstandswert in der Datei.")+' Für die Performance kannst du ihn später pro Position von Hand eintragen.</p>':'')
  +I.rows.slice(0,40).map(x=>'<div class="rw"><div>'+esc(x.n)+'<small>'+x.k+' · '+x.r+(x.c>0?" · Einstand "+F(x.c):"")+'</small></div><b>'+F(x.v)+'</b></div>').join("")+(I.rows.length>40?'<p class="s" style="margin:8px 0 0">… und '+(I.rows.length-40)+' weitere.</p>':'')+'</div>';
 return h+'<button class="btn" onclick="pfApply()">Portfolio übernehmen</button><button class="lk" onclick="pfCancel()">Abbrechen</button>'}
function tPf(sg){
 if(U.pfi)return pfPrev();

 if(!D.pf||!D.pf.rows.length)return sg+'<div class="card"><h2>Portfolio prüfen</h2><p class="s">Lade die Positionsliste aus deinem Depot (z. B. Saxo) oder von deiner Säule 3a (z. B. VIAC) als CSV-Datei hoch. Die Datei wird nur in deinem Browser gelesen. Die App zeigt dir, wie das Portfolio aufgeteilt ist, wo Klumpenrisiken liegen und wie die Performance aussieht. Speichere Excel- oder PDF-Listen vorher als CSV.</p>'+pfBtn("CSV-Datei auswählen")+'<p class="s" style="margin:12px 0 0">Gespeichert werden Name, ISIN, Wert und Einstandswert pro Position, genau wie die anderen Daten in der App. Kurse holt die App nicht automatisch. Lade die Datei bei Bedarf neu hoch, dann entsteht auch der Verlauf.</p></div>'+aiCard(U.pfAi,"U.pfAi="+(U.pfAi?0:1));
 const a=pfAn(),H=pfHist(),P=D.pf,g=a.kv-a.kc,gp=a.kc>0?g/a.kc*100:0,sn=D.pfh||[];
 let h=sg+'<div class="card"><div class="ch"><div><span class="lb">Portfolio · Stand '+esc(P.d.slice(8)+"."+P.d.slice(5,7)+"."+P.d.slice(0,4))+'</span><b class="big2">'+F(a.V)+'</b></div>'+pfBtn("Aktualisieren","sm")+'</div>';
 if(a.nc){h+='<div class="gl2 '+(g>=0?"up":"dn")+'"><span>'+(g>=0?"▲ Gewinn":"▼ Verlust")+' gegenüber Einstand</span><b>'+sgn(g)+'</b><em>'+(gp>=0?"+":"−")+Math.abs(gp).toFixed(1)+' %</em></div>';
  if(a.cover<1)h+='<p class="s" style="margin:8px 0 0">Berechnet für '+a.nc+' von '+a.n+' Positionen mit bekanntem Einstandswert.</p>'}
 else h+='<p class="s" style="margin:10px 0 0">Kein Einstandswert vorhanden. Trage ihn pro Position ein (Tippen), dann zeigt die App Gewinn und Verlust.</p>';
 if(sn.length>=2){const f=sn[0],l=sn[sn.length-1];if(f.c>0&&l.c>0&&f.f&&l.f){const d=l.g-f.g;h+='<div class="lg tot"><span>Gewinn seit erstem Upload ('+f.d.slice(8)+'.'+f.d.slice(5,7)+'.'+f.d.slice(2,4)+')</span><b class="'+(d>=0?"pos":"neg")+'">'+sgn(d)+'</b></div><p class="s" style="margin:4px 0 0">Neue Einzahlungen sind nicht eingerechnet, weil sie auch den Einstandswert erhöhen.</p>'}}
 h+='</div>';
 if(H.length>=2)h+='<div class="card"><h2>Verlauf</h2>'+wchart(H,[],0)+'<p class="s" style="margin:6px 0 0">Gesamtwert bei deinen Uploads, Einzahlungen und Kursänderungen zusammen.</p></div>';
 const CP=PCL.filter(k=>a.cl[k]>0).map(k=>[k,a.cl[k],PCC[k]]);
 h+='<div class="card"><h2>Aufteilung</h2>'+rng(CP,"Portfolio",F(a.V))+CP.map(p=>'<div class="lg"><span><u style="background:'+p[2]+'"></u>'+p[0]+'<em>'+pct(p[1]/a.V*100)+'</em></span><b>'+F(p[1])+'</b></div>').join("")+'</div>';
 if(a.eq>0){const RP=PRG.filter(k=>a.rg[k]>0).map(k=>[k,a.rg[k],PRC[k]]);
  h+='<div class="card"><h2>Regionen der Aktien</h2>'+RP.map(p=>'<div class="lg"><span><u style="background:'+p[2]+'"></u>'+p[0]+'</span><b>'+pct(p[1]/a.eq*100)+'</b></div><div class="pg"><i style="width:'+Math.min(100,p[1]/a.eq*100).toFixed(1)+'%;background:'+p[2]+'"></i></div>').join("")+'<div class="lg tot"><span>USA-Anteil (geschätzt)</span><b>'+pct(a.us/a.eq*100)+'</b></div></div>'}
 h+='<div class="card"><h2>Grösste Positionen</h2>'+a.top.slice(0,5).map(o=>'<div class="lg"><span>'+esc(o.x.n)+'</span><b>'+pct(o.w)+'</b></div><div class="pg '+(o.x.k=="Aktien"&&o.x.t=="Einzeltitel"?(o.w>20?"bad":o.w>10?"warn":""):"")+'"><i style="width:'+Math.min(100,o.w).toFixed(1)+'%"></i></div>').join("")+'</div>';
 h+='<div class="card"><h2>Hinweise</h2>'+(a.wn.length?a.wn.map(w=>'<div class="pw '+w[0]+'"><i></i><div><b>'+esc(w[1])+'</b>'+esc(w[2])+'</div></div>').join(""):'<div class="pw ok"><i></i><div><b>Nichts Auffälliges</b>Nach den einfachen Regeln der App gibt es keine grossen Klumpen.</div></div>')+'<p class="s" style="margin:12px 0 0">Die Einordnung stammt aus den Namen der Positionen und einfachen Faustregeln. Das ist keine Anlageberatung. Prüfe Klasse und Region unter «Positionen».</p></div>';
 h+=aiCard(U.pfAi,"U.pfAi="+(U.pfAi?0:1));
 h+='<div class="card"><div class="ch"><h2>KI-Einschätzung</h2></div>'+(P.ai?'<p class="s" style="margin:0">Stand '+P.ai.d.slice(8)+'.'+P.ai.d.slice(5,7)+'.'+P.ai.d.slice(0,4)+'</p><div class="aitx">'+esc(P.ai.text)+'</div>':'<p class="s" style="margin:0">Die KI ordnet Positionen genauer ein und schreibt eine kurze Einschätzung. Dabei gehen nur Namen, ISIN und prozentuale Anteile hinaus.</p>')+'<button class="btn ghost" '+(U.pfBusy?"disabled":"")+' onclick="pfAI()">'+(U.pfBusy?"KI arbeitet …":(P.ai?"Neu einschätzen":"Mit KI einschätzen"))+'</button></div>';
 h+='<div class="card"><h2>Positionen</h2><p class="s">Tippe auf eine Position, um Klasse, Region, Einstandswert oder Kosten zu ändern.</p>'+a.W.map((o,i)=>{const x=o.x,gp2=x.c>0?(x.v-x.c)/x.c*100:null;return'<div class="rw ed" onclick="openPos('+i+')"><div>'+esc(x.n)+'<small>'+x.k+' · '+x.r+' · '+pct(o.w)+(x.ter!=null?" · TER "+(x.terAi?"~":"")+x.ter+" %":"")+'</small></div><div class="r"><b>'+F(x.v)+'</b>'+(gp2!==null?'<span class="tg '+(gp2>=0?"ok":"late")+'">'+(gp2>=0?"+":"−")+Math.abs(gp2).toFixed(1)+' %</span>':'')+'</div></div>'}).join("")+'</div>';
 return h+'<button class="btn ghost dng" onclick="pfDel()">Portfolio löschen</button>'}

const PAGES={home:tHome,ist:tAus,goal:tGoals,wea:tWea,more:tMore,chk:tChk,tip:tTip,set:tSet,imp:tImp};
function R(){
 const sub=["chk","tip","set"].includes(U.tab),act=sub?"more":U.tab==="imp"?"ist":U.tab;
 $("v").innerHTML=(sub?'<button class="bk" onclick="tab(\'more\')">‹ Mehr</button>':U.tab==="imp"?'<button class="bk" onclick="tab(\'ist\')">‹ Ausgaben</button>':'')+PAGES[U.tab]();
 $("nv").innerHTML=NAV.map(t=>'<button class="'+(act==t[0]?"on":"")+'" onclick="tab(\''+t[0]+'\')"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="'+(t[0]=="more"?3:1.8)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+IC[t[0]]+'"/></svg><span>'+t[1]+'</span></button>').join("");
 if(U.tab=="ist"&&U.as=="e")ires();
 if(U.tab=="ist"&&U.as=="b"&&U.ab)fs();
 if(U.tab=="wea"&&U.ws=="prog")wc();if(U.tab=="imp"&&U.imp)impSum()}
function tab(t){U.tab=t;if(t=="ist"||t=="home")U.im=curK();R();scrollTo(0,0)}

function carCalc(){
 const c=calc(),A=(c.by.Auto||0)*12,km=D.km||0,k=D.car||{},P=+k.price||0;
 if(!(A>0)||!(km>0))return null;
 const a=+k.age||0,d=Math.min(.3,(.11+.01*km/1e4)*Math.max(.5,1-.07*a)),val=t=>P*Math.pow(1-d,t),cost=n=>(P-val(n)+A*n)/(n*km);
 const n0=Math.max(T0.getFullYear()-(+k.year||T0.getFullYear())+1,1),yo=n0-1+T0.getMonth()/12;
 return{A,km,P,d,dep:val(n0-1)-val(n0),cost,n0,rest:val(yo)}}
function carChart(cc){
 const W=320,H=120,v=[];for(let n=1;n<=15;n++)v.push(cc.cost(n)*100);
 const mx=Math.max(...v),mn=Math.min(...v)*.9,X=i=>(i/14*W).toFixed(1),Y=y=>(H-(y-mn)/(mx-mn||1)*H).toFixed(1),p=v.map((y,i)=>X(i)+","+Y(y)).join(" "),i0=Math.min(Math.max(cc.n0,1),15)-1;
 return'<svg viewBox="0 0 320 130" style="width:100%;display:block;overflow:visible;margin-top:10px"><polygon points="0,'+H+' '+p+' '+W+','+H+'" fill="var(--pri)" opacity=".12"/><polyline points="'+p+'" fill="none" stroke="var(--pri)" stroke-width="2.5" stroke-linejoin="round"/><circle cx="'+X(i0)+'" cy="'+Y(v[i0])+'" r="5" fill="var(--gold)"/></svg><div class="ax"><span>1 Jahr Besitz</span><span>15 Jahre</span></div>'}

/* ===== Kalender-Export (.ics), funktioniert mit Google, Samsung, Apple und Outlook ===== */
const ICAL='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/></svg>';
const APPURL="https://budgetpilot26.github.io/Finanzplaner/";
const p2=n=>String(n).padStart(2,"0"),ie=t=>String(t).replace(/\\/g,"\\\\").replace(/;/g,"\;").replace(/,/g,"\\,").replace(/\r?\n/g,"\\n");
const fold=l=>{let o="",i=0;while(l.length-i>60){o+=l.slice(i,i+60)+"\r\n ";i+=60}return o+l.slice(i)};
function nextOcc(day,freq,mon){
 const t=new Date(),y=t.getFullYear(),m=t.getMonth(),td=t.getDate(),dim=(yy,mm)=>new Date(yy,mm+1,0).getDate();
 if(freq=="y"){let yy=y;if(new Date(yy,mon-1,Math.min(day,dim(yy,mon-1)))<new Date(y,m,td))yy++;return[yy,mon,Math.min(day,dim(yy,mon-1))]}
 let yy=y,mm=m,dd=Math.min(day,dim(yy,mm));if(dd<td){mm++;if(mm>11){mm=0;yy++}dd=Math.min(day,dim(yy,mm))}
 return[yy,mm+1,dd]}
function icsEv(id,sum,desc,st,hh,rr,al){
 const z=new Date().toISOString().replace(/[-:]|\.\d{3}/g,""),L=["BEGIN:VEVENT","UID:fp-"+id+"@budgetpilot26.github.io","DTSTAMP:"+z,"DTSTART:"+st[0]+p2(st[1])+p2(st[2])+"T"+hh+"0000","DURATION:PT15M","SUMMARY:"+ie(sum),"DESCRIPTION:"+ie(desc),"RRULE:"+rr];
 al.forEach(a=>L.push("BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+ie(sum),"TRIGGER:"+a,"END:VALARM"));
 L.push("END:VEVENT");return L}
function payEv(x){
 const dd=x.day>28?-1:x.day,y=x.freq=="y",rr=y?"FREQ=YEARLY;BYMONTH="+(+x.mon)+";BYMONTHDAY="+dd:"FREQ=MONTHLY;BYMONTHDAY="+dd;
 return icsEv("pay-"+x.id,"Zahlung: "+x.name+" ("+D.cur+" "+Math.round(x.amt*100)/100+")",(y?"Fällig am "+x.day+". "+MN[x.mon-1]+".":"Fällig jeden Monat am "+x.day+".")+" Im Finanzplaner abhaken: "+APPURL,nextOcc(x.day,x.freq,+x.mon),"09",rr,D.lead>0?["-P"+D.lead+"D","PT0M"]:["PT0M"])}
function dlIcs(fn,ev){
 const t=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Finanzplaner//DE","CALSCALE:GREGORIAN","METHOD:PUBLISH"].concat(ev,["END:VCALENDAR"]).map(fold).join("\r\n")+"\r\n";
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:"text/calendar;charset=utf-8"}));a.download=fn;document.body.appendChild(a);a.click();
 setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);return t}
function calOne(id){const x=D.items.find(z=>z.id==id);if(x)dlIcs("zahlung-"+x.name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+".ics",payEv(x))}
function calAll(){const L=D.items.filter(x=>x.day>0&&!x.trk),ev=[];L.forEach(x=>payEv(x).forEach(l=>ev.push(l)));
 if(!ev.length){bn("Es gibt keine Zahlungen mit Zahltag.");setTimeout(()=>bn(""),3000);return}dlIcs("finanzplaner-zahlungen.ics",ev)}
function calRem(){
 const v=+$("rd").value,rr="FREQ=MONTHLY;BYMONTHDAY="+v;
 dlIcs("finanzplaner-erinnerung.ics",icsEv("monatlich","Finanzplaner: Daten nachtragen","Ausgaben (Lebensmittel, Restaurant, Kleider usw.) nachtragen und Fixkosten abhaken: "+APPURL,nextOcc(v<0?31:v,"m",0),"18",rr,["PT0M"]))}
function calCard(){
 return'<div class="card"><h2>Kalender</h2><p class="s">Speichere deine Zahlungen als Kalendereintrag. Tippe oben bei einer Zahlung auf das Kalendersymbol oder nimm alle auf einmal. Öffne die heruntergeladene Datei, dann landet sie in deinem Kalender und wiederholt sich automatisch. Ändert sich ein Betrag oder Zahltag, lade die Datei neu.</p><button class="btn ghost" onclick="calAll()">Alle Zahlungen in den Kalender</button>'
  +'<label for="rd" style="margin-top:14px">Monatliche Erinnerung: Daten nachtragen</label><select id="rd">'+[[1,"am 1. des Monats"],[3,"am 3. des Monats"],[5,"am 5. des Monats"],[10,"am 10. des Monats"],[25,"am 25. des Monats"],[-1,"am letzten Tag des Monats"]].map(o=>'<option value="'+o[0]+'">'+o[1]+'</option>').join("")+'</select><button class="btn ghost" onclick="calRem()">Erinnerung in den Kalender</button></div>'}

/* ===== Firebase: Login und Synchronisation ===== */
const firebaseConfig={
  apiKey:"AIzaSyApm_qGr0MC00JMIEZATQLYvDyX7ZubW7Q",
  authDomain:"finanzplaner-da1de.firebaseapp.com",
  projectId:"finanzplaner-da1de",
  storageBucket:"finanzplaner-da1de.firebasestorage.app",
  messagingSenderId:"246005064676",
  appId:"1:246005064676:web:f6562a1aeaa1a581f09df1"
};
firebase.initializeApp(firebaseConfig);
const auth=firebase.auth(),db=firebase.firestore();
db.enablePersistence({synchronizeTabs:true}).catch(()=>{});
const typing=()=>{const a=document.activeElement;return a&&/INPUT|SELECT/.test(a.tagName)&&$("v").contains(a)};

auth.onAuthStateChanged(u=>{
 if(unsub){unsub();unsub=null}
 ready=false;
 if(u){
  uid=u.uid;
  $("login").className="hide";$("app").className="";$("nv").className="";
  $("v").innerHTML='<p class="s">Daten werden geladen …</p>';
  unsub=ref().onSnapshot(s=>{
   if(s.metadata.hasPendingWrites)return;
   if(s.exists){D=Object.assign(mk(),s.data());fix();ready=true;if(!typing())R()}
   else if(!s.metadata.fromCache){D=mk();fix();ready=true;sv();R()}
  },e=>bn("Fehler beim Laden: "+e.message));
 }else{
  uid=null;D=mk();
  $("app").className="hide";$("nv").className="hide";$("login").className="";
 }
});

function errText(e){
 const m={"auth/invalid-credential":"E-Mail oder Passwort falsch.","auth/invalid-email":"Ungültige E-Mail-Adresse.","auth/email-already-in-use":"Diese E-Mail ist schon registriert.","auth/weak-password":"Das Passwort ist zu kurz (mind. 6 Zeichen).","auth/missing-password":"Bitte Passwort eingeben.","auth/network-request-failed":"Keine Internetverbindung.","auth/too-many-requests":"Zu viele Versuche. Bitte später erneut probieren."};
 return m[e.code]||e.message}
function signIn(){$("lerr").textContent="";$("lok").textContent="";auth.signInWithEmailAndPassword($("em").value.trim(),$("pw").value).catch(e=>$("lerr").textContent=errText(e))}
function signUp(){$("lerr").textContent="";$("lok").textContent="";if($("pw").value.length<10){$("lerr").textContent="Bitte wähle ein Passwort mit mindestens 10 Zeichen.";return}auth.createUserWithEmailAndPassword($("em").value.trim(),$("pw").value).catch(e=>$("lerr").textContent=errText(e))}
function reset(){
 const e=$("em").value.trim();$("lerr").textContent="";$("lok").textContent="";
 if(!e){$("lerr").textContent="Bitte zuerst deine E-Mail eintragen.";return}
 auth.sendPasswordResetEmail(e).then(()=>$("lok").textContent="Wir haben dir eine E-Mail zum Zurücksetzen geschickt.").catch(x=>$("lerr").textContent=errText(x))}
function wipe(){
 if(!confirm("Alle Einträge löschen und leer starten? Das lässt sich nicht rückgängig machen."))return;
 D=mk();D.items=[];D.inc.gross=0;D.cash=0;D.paid={};fix();sv();R()}

if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));

