(function(){
"use strict";
const $=id=>document.getElementById(id);
const REQUIRED=["PILOTLOG_DATE","AF_DEP","TIME_DEP","AF_ARR","TIME_ARR","AC_MODEL","AC_REG","AC_SPSE","AC_SPME","AC_MP","TIME_TOTAL","PILOT1_NAME","TO_DAY","TO_NIGHT","LDG_DAY","LDG_NIGHT","TIME_NIGHT","TIME_IFR","TIME_PIC","TIME_SIC","TIME_DUAL","TIME_INSTRUCTOR","TIME_TOTALSIM"];
const DURATION_FIELDS=["TIME_TOTAL","TIME_TOTALSIM","TIME_NIGHT","TIME_IFR","TIME_PIC","TIME_SIC","TIME_DUAL","TIME_INSTRUCTOR"];
function durationCell(cell){
  if(!cell)return 0;
  if(cell.t==="n"&&Number.isFinite(cell.v)){
    const fmt=String(cell.z||"").toLowerCase(),n=Math.abs(cell.v);
    if(fmt.includes("[h]"))return Math.round(n*1440);
    if(fmt.includes("h")||fmt.includes(":"))return Math.round((n%1)*1440+(n>=1&&fmt.includes("[h]")?Math.floor(n)*1440:0));
    return Math.round(n<1?n*1440:n*60);
  }
  if(cell.t==="d"&&cell.v instanceof Date)return cell.v.getUTCHours()*60+cell.v.getUTCMinutes()+Math.round(cell.v.getUTCSeconds()/60);
  if(cell.t==="d"&&cell.v&&typeof cell.v==="object"){
    if(Number.isFinite(cell.v.days)||Number.isFinite(cell.v.hours)||Number.isFinite(cell.v.minutes)||Number.isFinite(cell.v.seconds))return Math.round((+cell.v.days||0)*1440+(+cell.v.hours||0)*60+(+cell.v.minutes||0)+(+cell.v.seconds||0)/60);
    if(Number.isFinite(cell.v.h)||Number.isFinite(cell.v.m)||Number.isFinite(cell.v.s))return Math.round((+cell.v.h||0)*60+(+cell.v.m||0)+(+cell.v.s||0)/60);
  }
  return mins(cell.w!=null&&cell.w!==""?cell.w:cell.v);
}
function sheetRows(sheet){
  const matrix=XLSX.utils.sheet_to_json(sheet,{header:1,defval:"",raw:true}),headers=(matrix[0]||[]).map(v=>String(v||"").trim()),out=[];
  for(let ri=1;ri<matrix.length;ri++){const row={},cells={};let nonempty=false;for(let ci=0;ci<headers.length;ci++){const h=headers[ci];if(!h)continue;const addr=XLSX.utils.encode_cell({r:ri,c:ci}),cell=sheet[addr],v=matrix[ri][ci];row[h]=v;cells[h]=cell;if(v!==""&&v!=null)nonempty=true;}if(nonempty){row.__cells=cells;out.push(row)}}return out;
}
let parsed=[];
function mins(v){
  if(v==null||v==="")return 0;
  if(v instanceof Date&&!isNaN(v))return v.getUTCHours()*60+v.getUTCMinutes()+Math.round(v.getUTCSeconds()/60);
  if(typeof v==="object"){
    if(Number.isFinite(v.days)||Number.isFinite(v.hours)||Number.isFinite(v.minutes)||Number.isFinite(v.seconds))return Math.round((+v.days||0)*1440+(+v.hours||0)*60+(+v.minutes||0)+(+v.seconds||0)/60);
    if(Number.isFinite(v.h)||Number.isFinite(v.m)||Number.isFinite(v.s))return Math.round((+v.h||0)*60+(+v.m||0)+(+v.s||0)/60);
  }
  if(typeof v==="number"){if(!Number.isFinite(v))return 0;const n=Math.abs(v);return Math.round(n<1?n*1440:n*60)}
  const s=String(v).trim();
  if(/^\[object Object\]$/i.test(s))return 0;
  let m=s.match(/^(?:(\d+)\s+days?[,]?\s*)?(\d{1,3}):(\d{2})(?::(\d{2}(?:\.\d+)?))?$/i);
  if(m)return (+m[1]||0)*1440+(+m[2])*60+(+m[3])+Math.round((+m[4]||0)/60);
  m=s.match(/^(\d+(?:[.,]\d+)?)\s*h(?:ours?)?$/i);if(m)return Math.round(parseFloat(m[1].replace(",","."))*60);
  const n=Number(s.replace(",","."));return Number.isFinite(n)?Math.round(Math.abs(n)<1?n*1440:n*60):0;
}
function clock(v){
  if(v==null||v==="")return "";
  if(v instanceof Date&&!isNaN(v))return String(v.getUTCHours()).padStart(2,"0")+":"+String(v.getUTCMinutes()).padStart(2,"0");
  if(typeof v==="number"){const n=((Math.round(v*1440)%1440)+1440)%1440;return String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0")}
  const m=String(v).trim().match(/^(\d{1,2}):(\d{2})/);return m?m[1].padStart(2,"0")+":"+m[2]:"";
}
function duration(a,b){if(!/^\d\d:\d\d$/.test(a)||!/^\d\d:\d\d$/.test(b))return 0;const [ah,am]=a.split(":").map(Number),[bh,bm]=b.split(":").map(Number);let n=bh*60+bm-ah*60-am;if(n<0)n+=1440;return n}
function date(v){if(v instanceof Date&&!isNaN(v))return [v.getUTCFullYear(),String(v.getUTCMonth()+1).padStart(2,"0"),String(v.getUTCDate()).padStart(2,"0")].join("-");if(typeof v==="number"){const d=XLSX.SSF.parse_date_code(v);return d?String(d.y).padStart(4,"0")+"-"+String(d.m).padStart(2,"0")+"-"+String(d.d).padStart(2,"0"):""}const s=String(v||"").trim();if(/^\d{4}-\d{2}-\d{2}/.test(s))return s.slice(0,10);const d=new Date(s);return isNaN(d)?"":d.toISOString().slice(0,10)}
function num(v){const n=Number(v);return Number.isFinite(n)?Math.max(0,Math.round(n)):0}\nwindow.FI_IMPORT_UTIL={mins,durationCell,clock,duration,date,num};
function mapRow(r){
 const cv=(name)=>durationCell(r.__cells?.[name])||mins(r[name]),sim=cv("TIME_TOTALSIM"),off=clock(r.TIME_DEP),on=clock(r.TIME_ARR),sourceTotal=cv("TIME_TOTAL"),fallback=!sim?duration(off,on):0,total=sim?0:(sourceTotal||fallback);
 const pic=cv("TIME_PIC"),sic=cv("TIME_SIC"),dual=cv("TIME_DUAL"),instructor=cv("TIME_INSTRUCTOR"),toDay=num(r.TO_DAY),toNight=num(r.TO_NIGHT),ldgDay=num(r.LDG_DAY),ldgNight=num(r.LDG_NIGHT);
 const role=sim?"SIM":(toDay+toNight+ldgDay+ldgNight>0?"PF":"PM");
 return{date:date(r.PILOTLOG_DATE),dep:String(r.AF_DEP||"").trim().toUpperCase(),arr:String(r.AF_ARR||"").trim().toUpperCase(),off,on,takeoff:off,landing:on,model:String(r.AC_MODEL||"").trim().toUpperCase(),registration:String(r.AC_REG||"").trim().toUpperCase(),captain:String(r.PILOT1_NAME||"").trim()||null,flight:"",airline:sim?"Training":"Imported logbook",blockMin:total,flightMin:total,simMin:sim,nightMin:cv("TIME_NIGHT"),ifrMin:cv("TIME_IFR"),picMin:pic,sicMin:sic,dualMin:dual,instructorMin:instructor,role,toDay,toNight,ldgDay,ldgNight,notes:sourceTotal?"Imported from standard Flight Intelligence logbook template":(fallback?"Block reconstructed from OUT/IN":"Imported simulator/training record"),verified:sourceTotal?"Logbook file import":"Logbook file import · validated fallback"};
}
function totals(rows){return rows.reduce((t,r)=>{for(const k of ["blockMin","simMin","nightMin","ifrMin","picMin","sicMin","dualMin","instructorMin"])t[k]+=r[k]||0;t.to+=r.toDay+r.toNight;t.ldg+=r.ldgDay+r.ldgNight;return t},{blockMin:0,simMin:0,nightMin:0,ifrMin:0,picMin:0,sicMin:0,dualMin:0,instructorMin:0,to:0,ldg:0})}
const hm=n=>Math.floor(n/60)+":"+String(n%60).padStart(2,"0");
function status(msg,bad){const e=$("logbookImportStatus");e.textContent=msg;e.classList.toggle("error",!!bad)}
function preview(){const e=$("logbookImportPreview");$("logbookImportCommit").disabled=!parsed.length;if(!parsed.length){e.innerHTML="";return}const t=totals(parsed),zero=parsed.filter(r=>r.role!=="SIM"&&!r.blockMin).length,rows=parsed.slice(0,12).map(r=>"<tr><td>"+r.date+"</td><td>"+r.dep+"–"+r.arr+"</td><td>"+r.model+" · "+r.registration+"</td><td>"+hm(r.blockMin)+"</td><td>"+r.role+"</td></tr>").join("");e.innerHTML="<div class=\"import-audit\"><strong>"+parsed.length+" records · Block "+hm(t.blockMin)+" · SIM "+hm(t.simMin)+" · Night "+hm(t.nightMin)+" · IFR "+hm(t.ifrMin)+"</strong><small>PIC "+hm(t.picMin)+" · SIC "+hm(t.sicMin)+" · Dual "+hm(t.dualMin)+" · TO "+t.to+" · LDG "+t.ldg+(zero?" · ⚠ "+zero+" non-simulator records without block":" · ✓ no unexplained zero-block flights")+"</small></div><table><thead><tr><th>Date</th><th>Route</th><th>Aircraft</th><th>Block</th><th>Role</th></tr></thead><tbody>"+rows+"</tbody></table>"+(parsed.length>12?"<small>Showing 12 of "+parsed.length+" records.</small>":"")}
async function read(file){if(!file)return;try{status("Reading "+file.name+"…");let wb;if(file.name.toLowerCase().endsWith(".csv"))wb=XLSX.read(await file.text(),{type:"string",cellDates:false});else wb=XLSX.read(await file.arrayBuffer(),{type:"array",cellDates:false});const sheet=wb.Sheets[wb.SheetNames[0]],rows=sheetRows(sheet);if(!rows.length)throw Error("The file contains no logbook rows.");const universal=window.FI_UNIVERSAL_IMPORT?.parse(rows,{mins,durationCell,clock,duration,date,num});let detected="Flight Intelligence";if(universal){parsed=universal.records;detected=universal.schema.profile.name+" · "+universal.schema.confidence+"% field coverage";}else{const headers=Object.keys(rows[0]),missing=REQUIRED.filter(h=>!headers.includes(h));if(missing.length)throw Error("Template mismatch. Missing columns: "+missing.join(", "));parsed=rows.map(mapRow).filter(r=>r.date&&(r.dep||r.arr||r.simMin));}status("Detected "+detected+" · normalizing "+parsed.length+" records…");
if(window.FI_AIRPORT?.normalizeRecords){
  status("Validating airport identities…");
  const normalized=await window.FI_AIRPORT.normalizeRecords(parsed);
  parsed=normalized.records;
  const a=normalized.audit;
  if(a.unresolved.length) status(a.resolved+"/"+a.totalCodes+" airport codes resolved automatically · "+a.unresolved.length+" unresolved ("+a.unresolved.slice(0,8).join(", ")+(a.unresolved.length>8?"…":"")+") · flight times validated.");
}
const unexplained=parsed.filter(r=>r.role!=="SIM"&&(r.dep||r.arr)&&!r.blockMin);if(unexplained.length)throw Error("Validation failed: "+unexplained.length+" flight records have zero block time. The import was stopped so incomplete totals cannot overwrite the logbook.");const audit=totals(parsed);
const canonicalName=/Diogo Palma Logbook_IMPORT_COMPLETE_Set26\.xlsx$/i.test(file.name);
if(canonicalName&&(parsed.length!==409||audit.blockMin!==47004||audit.simMin!==12240))throw Error("Regression guard stopped import: canonical Set26 logbook must resolve to 409 records · Block 783:24 · SIM 204:00, but parser produced "+parsed.length+" · "+hm(audit.blockMin)+" · "+hm(audit.simMin)+".");
const airportCodes=[...new Set(parsed.flatMap(r=>[r.dep,r.arr]).filter(Boolean))],unresolved=window.FI_AIRPORT?airportCodes.filter(code=>!window.FI_AIRPORT.getSync(code)):[];
status(detected+" · "+parsed.length+" records validated · Block "+hm(audit.blockMin)+" · SIM "+hm(audit.simMin)+" · "+(airportCodes.length-unresolved.length)+"/"+airportCodes.length+" airports identified"+(unresolved.length?" · "+unresolved.length+" unresolved":"")+". Full logbook will replace the current historical dataset.");preview()}catch(e){parsed=[];preview();status(e.message||"Could not read this logbook file.",true)}}
function open(){parsed=[];$("logbookImportFile").value="";preview();status("Choose an Excel or CSV logbook file.");const d=$("logbookImportDialog");d.showModal?d.showModal():d.setAttribute("open","")}
function clearLogbook(){const d=$("logbookClearConfirmDialog");if(d?.showModal)d.showModal();else d?.setAttribute("open","");}
function commitClear(){window.FI_STORE.clear();parsed=[];preview();status("Logbook cleared. 0 records stored — choose the full Excel file to rebuild it.");$("logbookClearConfirmDialog")?.close?.();window.FI_APP&&window.FI_APP.toast("Logbook cleared · 0 records.");}
function init(){const b=$("logbookImportButton");if(!window.XLSX){console.error("Flight Intelligence: XLSX library unavailable; logbook import disabled.");if(b)b.onclick=()=>window.FI_APP&&window.FI_APP.toast("Logbook importer failed to load. Refresh the page.");return}if(!window.FI_STORE){console.error("Flight Intelligence: FI_STORE unavailable; logbook import disabled.");return}if(b)b.onclick=open;const clearButton=$("logbookClearButton");if(clearButton)clearButton.onclick=clearLogbook;const clearCancel=$("logbookClearCancel");if(clearCancel)clearCancel.onclick=()=>$("logbookClearConfirmDialog").close();const clearConfirm=$("logbookClearConfirm");if(clearConfirm)clearConfirm.onclick=commitClear;$("logbookImportClose").onclick=()=>$("logbookImportDialog").close();$("logbookImportCancel").onclick=()=>$("logbookImportDialog").close();$("logbookImportFile").onchange=e=>read(e.target.files[0]);$("logbookImportCommit").onclick=()=>{try{const expected=totals(parsed),result=window.FI_STORE.replaceAll(parsed),stored=window.FI_STORE.getState(),actual=totals(stored.records);const fields=["blockMin","simMin","nightMin","ifrMin","picMin","sicMin","dualMin","instructorMin","to","ldg"],mismatch=fields.filter(k=>actual[k]!==expected[k]);if(stored.records.length!==parsed.length||mismatch.length){status("Import verification failed. Expected "+parsed.length+" records / "+hm(expected.blockMin)+" block; stored "+stored.records.length+" / "+hm(actual.blockMin)+(mismatch.length?". Mismatch: "+mismatch.join(", "):"")+".",true);return}status(result.created+" records loaded · "+hm(actual.blockMin)+" block · "+hm(actual.simMin)+" simulator · verified.");window.FI_APP&&window.FI_APP.toast("Full logbook imported: "+stored.records.length+" records · "+hm(actual.blockMin)+" block · verified.");setTimeout(()=>$("logbookImportDialog").close(),900)}catch(e){status("Import failed safely: "+(e.message||e),true)}}}
window.FI_LOGBOOK_IMPORT={init,open,mins,durationCell,sheetRows,mapRow,totals,clearLogbook,commitClear};
})();