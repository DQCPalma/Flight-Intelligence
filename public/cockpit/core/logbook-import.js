(function(){
"use strict";
const $=id=>document.getElementById(id);
const REQUIRED=["PILOTLOG_DATE","AF_DEP","TIME_DEP","AF_ARR","TIME_ARR","AC_MODEL","AC_REG","AC_SPSE","AC_SPME","AC_MP","TIME_TOTAL","PILOT1_NAME","TO_DAY","TO_NIGHT","LDG_DAY","LDG_NIGHT","TIME_NIGHT","TIME_IFR","TIME_PIC","TIME_SIC","TIME_DUAL","TIME_INSTRUCTOR","TIME_TOTALSIM"];
let parsed=[];
function mins(v){
  if(v==null||v==="")return 0;
  if(v instanceof Date&&!isNaN(v))return v.getUTCHours()*60+v.getUTCMinutes()+Math.round(v.getUTCSeconds()/60);
  if(typeof v==="number"){if(!Number.isFinite(v))return 0;return Math.round(Math.abs(v)<10?v*1440:v*60)}
  const s=String(v).trim();
  let m=s.match(/^(?:(\\d+)\\s+days?[,]?\\s*)?(\\d{1,3}):(\\d{2})(?::(\\d{2}(?:\\.\\d+)?))?$/i);
  if(m)return (+m[1]||0)*1440+(+m[2])*60+(+m[3])+Math.round((+m[4]||0)/60);
  m=s.match(/^(\\d+(?:[.,]\\d+)?)\\s*h(?:ours?)?$/i);if(m)return Math.round(parseFloat(m[1].replace(",","."))*60);
  const n=Number(s.replace(",","."));return Number.isFinite(n)?Math.round(Math.abs(n)<10?n*1440:n*60):0;
}
function clock(v){
  if(v==null||v==="")return "";
  if(v instanceof Date&&!isNaN(v))return String(v.getUTCHours()).padStart(2,"0")+":"+String(v.getUTCMinutes()).padStart(2,"0");
  if(typeof v==="number"){const n=((Math.round(v*1440)%1440)+1440)%1440;return String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0")}
  const m=String(v).trim().match(/^(\\d{1,2}):(\\d{2})/);return m?m[1].padStart(2,"0")+":"+m[2]:"";
}
function duration(a,b){if(!/^\\d\\d:\\d\\d$/.test(a)||!/^\\d\\d:\\d\\d$/.test(b))return 0;const [ah,am]=a.split(":").map(Number),[bh,bm]=b.split(":").map(Number);let n=bh*60+bm-ah*60-am;if(n<0)n+=1440;return n}
function date(v){if(v instanceof Date&&!isNaN(v))return [v.getUTCFullYear(),String(v.getUTCMonth()+1).padStart(2,"0"),String(v.getUTCDate()).padStart(2,"0")].join("-");if(typeof v==="number"){const d=XLSX.SSF.parse_date_code(v);return d?String(d.y).padStart(4,"0")+"-"+String(d.m).padStart(2,"0")+"-"+String(d.d).padStart(2,"0"):""}const s=String(v||"").trim();if(/^\\d{4}-\\d{2}-\\d{2}/.test(s))return s.slice(0,10);const d=new Date(s);return isNaN(d)?"":d.toISOString().slice(0,10)}
function num(v){const n=Number(v);return Number.isFinite(n)?Math.max(0,Math.round(n)):0}
function mapRow(r){
 const sim=mins(r.TIME_TOTALSIM),off=clock(r.TIME_DEP),on=clock(r.TIME_ARR),sourceTotal=mins(r.TIME_TOTAL),fallback=!sim?duration(off,on):0,total=sourceTotal||fallback;
 const pic=mins(r.TIME_PIC),sic=mins(r.TIME_SIC),dual=mins(r.TIME_DUAL),instructor=mins(r.TIME_INSTRUCTOR),toDay=num(r.TO_DAY),toNight=num(r.TO_NIGHT),ldgDay=num(r.LDG_DAY),ldgNight=num(r.LDG_NIGHT);
 const role=sim?"SIM":(toDay+toNight+ldgDay+ldgNight>0?"PF":"PM");
 return{date:date(r.PILOTLOG_DATE),dep:String(r.AF_DEP||"").trim().toUpperCase(),arr:String(r.AF_ARR||"").trim().toUpperCase(),off,on,takeoff:off,landing:on,model:String(r.AC_MODEL||"").trim().toUpperCase(),registration:String(r.AC_REG||"").trim().toUpperCase(),captain:String(r.PILOT1_NAME||"").trim()||null,flight:"",airline:sim?"Training":"Imported logbook",blockMin:total,flightMin:total,simMin:sim,nightMin:mins(r.TIME_NIGHT),ifrMin:mins(r.TIME_IFR),picMin:pic,sicMin:sic,dualMin:dual,instructorMin:instructor,role,toDay,toNight,ldgDay,ldgNight,notes:sourceTotal?"Imported from standard Flight Intelligence logbook template":(fallback?"Block reconstructed from OUT/IN":"Imported simulator/training record"),verified:sourceTotal?"Logbook file import":"Logbook file import · validated fallback"};
}
function totals(rows){return rows.reduce((t,r)=>{for(const k of ["blockMin","simMin","nightMin","ifrMin","picMin","sicMin","dualMin","instructorMin"])t[k]+=r[k]||0;t.to+=r.toDay+r.toNight;t.ldg+=r.ldgDay+r.ldgNight;return t},{blockMin:0,simMin:0,nightMin:0,ifrMin:0,picMin:0,sicMin:0,dualMin:0,instructorMin:0,to:0,ldg:0})}
const hm=n=>Math.floor(n/60)+":"+String(n%60).padStart(2,"0");
function status(msg,bad){const e=$("logbookImportStatus");e.textContent=msg;e.classList.toggle("error",!!bad)}
function preview(){const e=$("logbookImportPreview");$("logbookImportCommit").disabled=!parsed.length;if(!parsed.length){e.innerHTML="";return}const t=totals(parsed),zero=parsed.filter(r=>r.role!=="SIM"&&!r.blockMin).length,rows=parsed.slice(0,12).map(r=>"<tr><td>"+r.date+"</td><td>"+r.dep+"–"+r.arr+"</td><td>"+r.model+" · "+r.registration+"</td><td>"+hm(r.blockMin)+"</td><td>"+r.role+"</td></tr>").join("");e.innerHTML="<div class=\"import-audit\"><strong>"+parsed.length+" records · Block "+hm(t.blockMin)+" · SIM "+hm(t.simMin)+" · Night "+hm(t.nightMin)+" · IFR "+hm(t.ifrMin)+"</strong><small>PIC "+hm(t.picMin)+" · SIC "+hm(t.sicMin)+" · Dual "+hm(t.dualMin)+" · TO "+t.to+" · LDG "+t.ldg+(zero?" · ⚠ "+zero+" non-simulator records without block":" · ✓ no unexplained zero-block flights")+"</small></div><table><thead><tr><th>Date</th><th>Route</th><th>Aircraft</th><th>Block</th><th>Role</th></tr></thead><tbody>"+rows+"</tbody></table>"+(parsed.length>12?"<small>Showing 12 of "+parsed.length+" records.</small>":"")}
async function read(file){if(!file)return;try{status("Reading "+file.name+"…");let wb;if(file.name.toLowerCase().endsWith(".csv"))wb=XLSX.read(await file.text(),{type:"string",cellDates:true});else wb=XLSX.read(await file.arrayBuffer(),{type:"array",cellDates:true});const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:"",raw:true});if(!rows.length)throw Error("The file contains no logbook rows.");const headers=Object.keys(rows[0]),missing=REQUIRED.filter(h=>!headers.includes(h));if(missing.length)throw Error("Template mismatch. Missing columns: "+missing.join(", "));parsed=rows.map(mapRow).filter(r=>r.date&&(r.dep||r.arr||r.simMin));const unexplained=parsed.filter(r=>r.role!=="SIM"&&!r.blockMin&&r.off&&r.on);if(unexplained.length)throw Error("Validation failed: "+unexplained.length+" flight records still have zero block despite OUT/IN times.");status(parsed.length+" records validated and ready. Full logbook will replace the current historical dataset.");preview()}catch(e){parsed=[];preview();status(e.message||"Could not read this logbook file.",true)}}
function open(){parsed=[];$("logbookImportFile").value="";preview();status("Choose an Excel or CSV logbook file.");const d=$("logbookImportDialog");d.showModal?d.showModal():d.setAttribute("open","")}
function init(){const b=$("logbookImportButton");if(b)b.onclick=open;$("logbookImportClose").onclick=()=>$("logbookImportDialog").close();$("logbookImportCancel").onclick=()=>$("logbookImportDialog").close();$("logbookImportFile").onchange=e=>read(e.target.files[0]);$("logbookImportCommit").onclick=()=>{const result=window.FI_STORE.replaceAll(parsed);status(result.created+" records loaded · full logbook rebuilt.");window.FI_APP&&window.FI_APP.toast("Logbook imported successfully.");setTimeout(()=>$("logbookImportDialog").close(),650)}}
window.FI_LOGBOOK_IMPORT={init,open,mins,mapRow,totals};
})();