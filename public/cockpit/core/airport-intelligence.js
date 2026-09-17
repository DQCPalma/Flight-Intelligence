(() => {
"use strict";
const OA="https://raw.githubusercontent.com/davidmegginson/ourairports-data/main/airports.csv";
const DB="flight-intelligence-airports", STORE="airports", META="meta", VERSION=1;
const mem=new Map(), aliases=new Map(), listeners=new Set();
const seed=window.FI_AIRPORTS||{};
const norm=v=>String(v||"").trim().toUpperCase().replace(/\s+/g,"");
const clean=v=>String(v||"").trim();
function canonical(raw){
  if(!raw)return null;
  const icao=norm(raw.icao||raw.icao_code||raw.gps_code||raw.ident);
  const iata=norm(raw.iata||raw.iata_code);
  const ident=norm(raw.ident);
  const local=norm(raw.local_code);
  const key=icao||iata||ident||local;
  if(!key)return null;
  return {key,icao:icao||"",iata:iata||"",ident:ident||key,localCode:local||"",name:clean(raw.name),city:clean(raw.city||raw.municipality),country:clean(raw.country||raw.iso_country),countryCode:clean(raw.countryCode||raw.iso_country),region:clean(raw.region||raw.iso_region),type:clean(raw.type),scheduledService:clean(raw.scheduled_service),lat:Number(raw.lat??raw.latitude_deg),lon:Number(raw.lon??raw.longitude_deg),source:raw.source||"OurAirports"};
}
function index(a){
  if(!a)return;
  mem.set(a.key,a);
  [a.key,a.icao,a.iata,a.ident,a.localCode].filter(Boolean).forEach(k=>aliases.set(norm(k),a.key));
}
Object.entries(seed).forEach(([icao,a])=>index(canonical({...a,icao,ident:icao,source:"Flight Intelligence seed"})));
function db(){
  return new Promise((resolve,reject)=>{const q=indexedDB.open(DB,VERSION);q.onupgradeneeded=()=>{const d=q.result;if(!d.objectStoreNames.contains(STORE)){const s=d.createObjectStore(STORE,{keyPath:"key"});["icao","iata","ident","localCode"].forEach(x=>s.createIndex(x,x,{unique:false}))}if(!d.objectStoreNames.contains(META))d.createObjectStore(META,{keyPath:"key"})};q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)});
}
function txGet(store,key){return db().then(d=>new Promise((resolve,reject)=>{const q=d.transaction(store).objectStore(store).get(key);q.onsuccess=()=>resolve(q.result||null);q.onerror=()=>reject(q.error)}))}
async function lookupDb(code){
  const c=norm(code); if(!c)return null; const d=await db();
  return new Promise(resolve=>{const s=d.transaction(STORE).objectStore(STORE),names=c.length===3?["iata","localCode","ident","icao"]:["icao","ident","localCode","iata"];let i=0;const next=()=>{if(i>=names.length)return resolve(null);const q=s.index(names[i++]).get(c);q.onsuccess=()=>q.result?resolve(q.result):next();q.onerror=next};next()});
}
async function get(code){
  const c=norm(code); if(!c)return null;
  const key=aliases.get(c); if(key&&mem.has(key))return mem.get(key);
  const a=await lookupDb(c); if(a)index(a); return a;
}
function getSync(code){const key=aliases.get(norm(code));return key?mem.get(key)||null:null}
function labelSync(code){const c=norm(code),a=getSync(c);if(!a)return c;const primary=a.iata||a.icao||a.ident||c,place=a.city||a.name;return place?primary+" · "+place:primary}
function parseCsv(text){
  const rows=[];let row=[],cell="",q=false;
  for(let i=0;i<text.length;i++){const ch=text[i];if(q){if(ch==='"'&&text[i+1]==='"'){cell+='"';i++}else if(ch==='"')q=false;else cell+=ch}else if(ch==='"')q=true;else if(ch===","){row.push(cell);cell=""}else if(ch==="\n"){row.push(cell);rows.push(row);row=[];cell=""}else if(ch!=="\r")cell+=ch}
  if(cell||row.length){row.push(cell);rows.push(row)}
  const h=rows.shift()||[];return rows.filter(r=>r.length>1).map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]||""])));
}
async function refresh(force=false){
  const meta=await txGet(META,"dataset").catch(()=>null),age=Date.now()-(meta?.updatedAt||0);
  if(!force&&meta&&age<7*864e5)return {updated:false,count:meta.count,updatedAt:meta.updatedAt};
  const res=await fetch(OA,{cache:"no-store"});if(!res.ok)throw Error("Airport dataset HTTP "+res.status);
  const records=parseCsv(await res.text()).map(canonical).filter(Boolean),d=await db();
  await new Promise((resolve,reject)=>{const t=d.transaction([STORE,META],"readwrite"),s=t.objectStore(STORE);s.clear();records.forEach(a=>s.put(a));t.objectStore(META).put({key:"dataset",updatedAt:Date.now(),count:records.length,source:"OurAirports Public Domain"});t.oncomplete=resolve;t.onerror=()=>reject(t.error)});
  records.forEach(index);listeners.forEach(fn=>fn({type:"refresh",count:records.length}));return {updated:true,count:records.length};
}
async function hydrate(codes){
  const unique=[...new Set((codes||[]).map(norm).filter(Boolean))],resolved=[],unresolved=[];
  for(const c of unique){const a=await get(c);(a?resolved:unresolved).push(a||c)}
  if(unresolved.length&&navigator.onLine){try{await refresh(false);unresolved.length=0;for(const c of unique){const a=await get(c);if(!a)unresolved.push(c)}}catch(_){}}
  return {resolved,unresolved};
}
async function normalizeRecords(records){
  const codes=[...new Set((records||[]).flatMap(r=>[r.dep,r.arr]).map(norm).filter(Boolean))],audit=await hydrate(codes);
  const map={};for(const c of codes){const a=await get(c);map[c]=a}
  return {records:(records||[]).map(r=>{const dep=map[norm(r.dep)],arr=map[norm(r.arr)];return {...r,dep:dep?.icao||dep?.ident||norm(r.dep),arr:arr?.icao||arr?.ident||norm(r.arr),depAirport:dep||null,arrAirport:arr||null}}),audit:{totalCodes:codes.length,resolved:codes.length-audit.unresolved.length,unresolved:audit.unresolved}};
}
async function warm(){
  const meta=await txGet(META,"dataset").catch(()=>null);if(!meta&&navigator.onLine)refresh(false).catch(()=>{});
}
window.FI_AIRPORT={get,getSync,label:labelSync,labelSync,hydrate,normalizeRecords,refresh,warm,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)},source:{name:"OurAirports",url:OA,license:"Public Domain"}};
window.FI_AIRPORTS=seed;
warm();
})();