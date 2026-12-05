(function(){
  "use strict";
  const $=id=>document.getElementById(id),esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ROSTER_SCRIPT_URL=document.currentScript?.src||new URL("core/roster-import.js",document.baseURI).href;
  const IATA={PMI:"LEPA",HAJ:"EDDV",FMO:"EDDG",STR:"EDDS",DUS:"EDDL",BER:"EDDB",MUC:"EDDM",NUE:"EDDN",LEJ:"EDDP",ERF:"EDDE",DRS:"EDDC",HAM:"EDDH",CGN:"EDDK",BRE:"EDDW",PAD:"EDLP",DTM:"EDLW",FKB:"EDSB",SCN:"EDDR",LPA:"GCLP",HRG:"HEGN",AGP:"LEMG",BSL:"LFSB",GRZ:"LOWG",SZG:"LOWS",VIE:"LOWW",FAO:"LPFR",ZRH:"LSZH",PRG:"LKPR",BIO:"LEBB",KRK:"EPKK",GOT:"ESGG",LNZ:"LOWL",FMM:"EDJA",BIA:"LFKB"};
  const providers=[{id:"eurowings-europe",name:"Eurowings Europe",airline:"Eurowings Europe",code:"EWE",description:"FlyBase · NetLine/Crew"},{id:"eurowings-germany",name:"Eurowings Germany",airline:"Eurowings GmbH",code:"EWG",description:"FlyBase · NetLine/Crew"}];
  let selected=null,preview=[];
  const BRIDGE_KEY="flight-intelligence.netline.capture.v1",BRIDGE_CHANNEL="flight-intelligence-netline";
  let bridgeChannel=null,bridgeTimer=0;
  const MONTHS={jan:1,january:1,ene:1,enero:1,fev:2,feb:2,february:2,fevereiro:2,febrero:2,mar:3,march:3,marco:3,"março":3,marzo:3,apr:4,april:4,abr:4,abril:4,may:5,mai:5,maio:5,mayo:5,jun:6,june:6,junho:6,junio:6,jul:7,july:7,julho:7,julio:7,aug:8,august:8,ago:8,agosto:8,sep:9,sept:9,september:9,setembro:9,septiembre:9,oct:10,october:10,out:10,outubro:10,octubre:10,nov:11,november:11,novembro:11,noviembre:11,dec:12,december:12,dez:12,dezembro:12,diciembre:12};
  const periodOf=(y,m)=>`${y}-${String(m).padStart(2,"0")}`;
  function detectRosterPeriod(text,fileName=""){
    const src=(String(fileName||"")+"\n"+String(text||"")).replace(/\u00a0/g," ");
    const candidates=[];
    for(const m of src.matchAll(/\b(20\d{2})[-/.](0?[1-9]|1[0-2])(?:[-/.]\d{1,2})?\b/g))candidates.push(periodOf(m[1],Number(m[2])));
    for(const m of src.matchAll(/\b(?:0?[1-9]|[12]\d|3[01])[-/.](0?[1-9]|1[0-2])[-/.](20\d{2})\b/g))candidates.push(periodOf(m[2],Number(m[1])));
    for(const m of src.matchAll(/\b([A-Za-zÀ-ÿ]{3,12})\s+(20\d{2})\b/gi)){const n=MONTHS[m[1].toLowerCase()];if(n)candidates.push(periodOf(m[2],n))}
    for(const m of src.matchAll(/\b(20\d{2})\s+([A-Za-zÀ-ÿ]{3,12})\b/gi)){const n=MONTHS[m[2].toLowerCase()];if(n)candidates.push(periodOf(m[1],n))}
    if(!candidates.length)return"";const count={};for(const p of candidates)count[p]=(count[p]||0)+1;return Object.entries(count).sort((a,b)=>b[1]-a[1])[0][0];
  }
  function resolveRosterPeriod(text,fileName,fallback){const detected=detectRosterPeriod(text,fileName);return detected||fallback||new Date().toISOString().slice(0,7)}
  const clock=v=>String(v||"").replace(/^([0-2]\d)([0-5]\d)$/,"$1:$2");
  function minutes(a,b){if(!/^\d\d:\d\d$/.test(a)||!/^\d\d:\d\d$/.test(b))return 0;const [ah,am]=a.split(":").map(Number),[bh,bm]=b.split(":").map(Number);let n=bh*60+bm-ah*60-am;if(n<0)n+=1440;return n}
  function iso(day,period){const [year,month]=period.split("-").map(Number);return `${year}-${String(month).padStart(2,"0")}-${String(Number(day)).padStart(2,"0")}`}
  function activityRecord(date,code,provider,off="",on="",type=""){
    const info=window.FI_ROSTER_CODES?.describe?.(code),resolvedType=type||info?.type||"duty";
    return {date,flight:code,dep:"",arr:"",off,on,model:"",registration:"",captain:"",airline:provider.airline,blockMin:0,simMin:0,durationMin:minutes(off,on),role:"PM",type:resolvedType,rosterCode:info?.canonicalCode||String(code||"").toUpperCase(),codeName:info?.name||"",codeDescription:info?.description||"",codeCategory:info?.category||"",notes:`Imported ${resolvedType} from Eurowings roster (${code}).`,verified:`Roster import · ${provider.name}`};
  }
  function classifyActivity(code){return window.FI_ROSTER_CODES?.describe?.(code)?.type||"duty"}
  function parseText(text,period,provider=selected||providers[0]){
    const lines=String(text).replace(/\u00a0/g," ").split(/\r?\n/).map(x=>x.replace(/\s+/g," ").trim()).filter(Boolean),records=[];
    let day="",duty=null;
    const add=record=>records.push({...record,airline:record.airline||provider.airline,verified:`Roster import · ${provider.name}`});
    const finishDuty=()=>{
      if(!duty)return;
      if(duty.checkIn&&duty.checkOut){
        const duration=minutes(duty.checkIn,duty.checkOut);
        add({date:duty.date,flight:"DUTY",dep:duty.start||"",arr:duty.end||"",off:duty.checkIn,on:duty.checkOut,model:"",registration:"",captain:"",blockMin:0,simMin:0,durationMin:duration,role:"PM",type:"duty",notes:`NetLine duty · C/I ${duty.checkIn} · C/O ${duty.checkOut}${duty.bt?" · BT "+duty.bt:""}${duty.fdp?" · FDP "+duty.fdp:""}`});
      }
      duty=null;
    };
    for(const line of lines){
      const explicit=line.match(/\b(\d{1,2})[./-](\d{1,2})[./-](20\d{2})\b/);if(explicit){const next=`${explicit[3]}-${explicit[2].padStart(2,"0")}-${explicit[1].padStart(2,"0")}`;if(day&&next!==day)finishDuty();day=next}
      const named=line.match(/^\s*(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s*(\d{1,2})\b/i);if(named){const next=iso(named[1],period);if(day&&next!==day)finishDuty();day=next}
      if(!day)continue;
      const ci=line.match(/\bC\/I\s+([A-Z]{3,4})\s+(\d{4}|\d{2}:\d{2})\b/i);
      if(ci){finishDuty();duty={date:day,start:IATA[ci[1]]||ci[1],checkIn:clock(ci[2]),checkOut:"",end:"",bt:"",fdp:""}}
      const co=line.match(/\bC\/O\s+(\d{4}|\d{2}:\d{2})\s+([A-Z]{3,4})\b/i);
      if(co){duty=duty||{date:day,start:"",checkIn:"",bt:"",fdp:""};duty.checkOut=clock(co[1]);duty.end=IATA[co[2]]||co[2]}
      const bt=line.match(/\[BT\s+(\d{1,2}:\d{2})\]/i);if(bt&&duty)duty.bt=bt[1];
      const fdp=line.match(/\[FDP\s+(\d{1,2}:\d{2})\]/i);if(fdp&&duty)duty.fdp=fdp[1];
      const flights=[...line.matchAll(/(?:^|\s)(EW)\s*(\d{3,4})\s+([A-Z]{3,4})\s+(\d{4}|\d{2}:\d{2})\s+(\d{4}|\d{2}:\d{2})\s+([A-Z]{3,4})(?:\s+([A-Z]{2}))?/g)];
      for(const m of flights){const off=clock(m[4]),on=clock(m[5]),dep=IATA[m[3]]||m[3],arr=IATA[m[6]]||m[6],blockMin=minutes(off,on);add({date:day,flight:`EW${m[2]}`,dep,arr,off,on,model:"A320",registration:"",captain:"",blockMin,flightMin:0,nightMin:0,ifrMin:blockMin,sicMin:blockMin,role:"PM",type:"flight",toDay:0,toNight:0,ldgDay:0,ldgNight:0,notes:"Scheduled sector imported from NetLine/Crew; actual registration, commander and times are completed from the logbook."})}
      const dh=line.match(/\bDH\/OS\s+(\d{2,4})\s+([A-Z]{3,4})\s+(\d{4}|\d{2}:\d{2})\s+(\d{4}|\d{2}:\d{2})\s+([A-Z]{3,4})\b/i);
      if(dh){const off=clock(dh[3]),on=clock(dh[4]);add({date:day,flight:`DH/OS ${dh[1]}`,dep:IATA[dh[2]]||dh[2],arr:IATA[dh[5]]||dh[5],off,on,model:"",registration:"",captain:"",blockMin:0,simMin:0,durationMin:minutes(off,on),role:"PM",type:"duty",notes:"Positioning / deadhead imported from NetLine/Crew."})}
      const sim=line.match(/\b(FT\d{2}(?:_[A-Z]{3})?|SIM|FSTD|FFS)\b\s+([A-Z]{3,4})?\s*(\d{4}|\d{1,2}:\d{2})\s+(\d{4}|\d{1,2}:\d{2})\b/i);
      if(sim){const off=clock(sim[3]),on=clock(sim[4]),duration=minutes(off,on);if(duration)add({date:day,flight:sim[1].toUpperCase(),dep:sim[2]?(IATA[sim[2]]||sim[2]):"",arr:"",off,on,model:"A320 FFS",registration:"",captain:"",airline:"Training",blockMin:0,simMin:duration,durationMin:duration,role:"SIM",type:"simulator",notes:"Simulator session imported from NetLine/Crew."})}
      if(!flights.length&&!dh&&!sim&&named){
        const body=line.replace(/^\s*(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s*\d{1,2}\s*/i,"").trim();
        const known=window.FI_ROSTER_CODES?.matchActivity?.(body),generic=!known?body.match(/^([A-Z0-9][A-Z0-9_+\/-]{0,20}(?:\s+R)?)(?=\s|$)/):null;
        const code=(known?.rawCode||generic?.[1]||"").toUpperCase().replace(/\s+/g," ");
        if(code&&code!=="---"){const times=[...body.matchAll(/\b(\d{4}|\d{1,2}:\d{2})\b/g)].map(m=>clock(m[1])).filter(v=>/^\d\d:\d\d$/.test(v)),off=times[0]||"",on=times[1]||"";add(activityRecord(day,code,provider,off,on,classifyActivity(code)))}
      }
    }
    finishDuty();
    const unique=[...new Map(records.map(r=>[[r.date,r.flight,r.dep,r.arr,r.off,r.on,r.role,r.type].join("|"),r])).values()];
    const grouped={};unique.filter(r=>r.type==="flight").forEach(r=>(grouped[r.date]??=[]).push(r));Object.values(grouped).forEach(dayRows=>dayRows.forEach((r,i)=>{const pf=dayRows.length===1||(dayRows.length===2&&i===0)||(dayRows.length>=3&&i<2);r.role=pf?"PF":"PM";r.ldgDay=pf?1:0;r.toDay=pf?1:0}));
    return unique
  }
  async function pdfText(file){const pdfModuleUrl=new URL("../vendor/pdf.min.mjs",ROSTER_SCRIPT_URL).href,workerUrl=new URL("../vendor/pdf.worker.min.mjs",ROSTER_SCRIPT_URL).href,pdfjs=await import(pdfModuleUrl);pdfjs.GlobalWorkerOptions.workerSrc=workerUrl;const pdf=await pdfjs.getDocument({data:await file.arrayBuffer()}).promise,out=[];for(let p=1;p<=pdf.numPages;p++){const page=await pdf.getPage(p),content=await page.getTextContent(),viewport=page.getViewport({scale:1}),matrix=viewport.transform,items=content.items.filter(i=>i.str?.trim()).map(i=>{const x=i.transform[4],y=i.transform[5];return{x:matrix[0]*x+matrix[2]*y+matrix[4],y:matrix[1]*x+matrix[3]*y+matrix[5],s:i.str.trim()}});for(let col=0;col<3;col++){const part=items.filter(i=>i.x>=viewport.width*col/3&&i.x<viewport.width*(col+1)/3).sort((a,b)=>Math.abs(a.y-b.y)>2?a.y-b.y:a.x-b.x);let y=null,line=[];for(const item of part){if(y!==null&&Math.abs(item.y-y)>2){out.push(line.join(" "));line=[]}line.push(item.s);y=item.y}if(line.length)out.push(line.join(" "))}}return out.join("\n")}
  function sheetText(file){return file.arrayBuffer().then(buf=>{const wb=XLSX.read(buf,{type:"array"}),ws=wb.Sheets[wb.SheetNames[0]];return XLSX.utils.sheet_to_csv(ws,{FS:" ",RS:"\n"})})}
  async function fileText(file){const ext=file.name.split(".").pop().toLowerCase();if(ext==="pdf")return pdfText(file);if(["xlsx","xls"].includes(ext))return sheetText(file);return file.text()}
  function setStatus(message,error=false){$("rosterStatus").textContent=message;$("rosterStatus").classList.toggle("error",error)}
  function renderProviders(){$("rosterProviderList").innerHTML=providers.map(p=>`<article data-provider="${p.id}" class="${p.id===selected?.id?"selected":""}" tabindex="0" role="button" aria-pressed="${p.id===selected?.id}"><span class="provider-logo">${p.code}</span><div><strong>${p.name}</strong><small>${p.description}</small></div><i>${p.id===selected?.id?"SELECTED":"CONNECT"}</i></article>`).join("");$("rosterProviderList").querySelectorAll("[data-provider]").forEach(card=>{const pick=()=>{selected=providers.find(p=>p.id===card.dataset.provider);preview=[];renderProviders();renderConnection();renderPreview();setStatus("Open FlyBase, then paste or choose the roster you want to import.")};card.onclick=pick;card.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pick()}}})}
  function renderConnection(){const panel=$("rosterConnectionPanel");panel.hidden=!selected;if(!selected)return;$("rosterConnectionTitle").textContent=`${selected.name} · FlyBase / NetLine Crew`;requestAnimationFrame(()=>$("rosterPortalButton").focus({preventScroll:true}))}
  function renderPreview(){$("rosterPreview").innerHTML=preview.length?`<div class="table-scroll"><table><thead><tr><th>Date</th><th>Flight / duty</th><th>Route</th><th>Off–On</th><th>Block</th><th>Type</th></tr></thead><tbody>${preview.slice(0,80).map(r=>`<tr><td>${esc(r.date.split("-").reverse().join("/"))}</td><td>${esc(r.flight)}</td><td>${esc(r.dep)}–${esc(r.arr)}</td><td>${esc(r.off)}–${esc(r.on)}</td><td>${String(Math.floor((r.blockMin||r.simMin||r.durationMin||0)/60)).padStart(2,"0")}:${String((r.blockMin||r.simMin||r.durationMin||0)%60).padStart(2,"0")}</td><td>${esc(r.type||r.role)}</td></tr>`).join("")}</tbody></table></div>`:"";$("rosterCommitButton").disabled=!preview.length}
  function analyseText(text,label,fileName=""){const chosen=$("rosterPeriod").value||new Date().toISOString().slice(0,7),period=resolveRosterPeriod(text,fileName||label,chosen);$("rosterPeriod").value=period;preview=parseText(text,period,selected||providers[0]);const months=[...new Set(preview.map(r=>r.date.slice(0,7)))];renderPreview();setStatus(preview.length?`${preview.length} roster items found in ${label} · detected period ${period}${months.length>1?` · spans ${months.join(", ")}`:""}. Review them before importing.`:`No roster items were recognised in ${label}. The roster period could not be applied safely.`,!preview.length)}
  async function handle(file){if(!file)return;try{setStatus(`Reading ${file.name}…`);analyseText(await fileText(file),file.name,file.name)}catch(e){preview=[];renderPreview();setStatus(`Could not read this roster: ${e.message}`,true)}}
  function capturePayload(raw){if(!raw)return null;if(typeof raw==="string")return{text:raw};if(raw.type&&raw.type!=="FI_NETLINE_ROSTER"&&raw.type!=="NETLINE_ROSTER")return null;return{text:String(raw.text||raw.content||""),period:raw.period||raw.month||"",providerId:raw.providerId||raw.provider||"",capturedAt:raw.capturedAt||new Date().toISOString(),source:raw.source||"NetLine/Crew companion"}}
  function acceptCapture(raw){const payload=capturePayload(raw);if(!payload||!payload.text.trim())return false;if(payload.providerId){const provider=providers.find(p=>p.id===payload.providerId);if(provider){selected=provider;renderProviders();renderConnection()}}if(/^\d{4}-\d{2}$/.test(payload.period))$("rosterPeriod").value=payload.period;analyseText(payload.text,payload.source||"NetLine/Crew companion");setStatus("Roster received from NetLine/Crew · "+preview.length+" items ready for review.");return true}
  function readBridgeStorage(){try{const raw=localStorage.getItem(BRIDGE_KEY);if(!raw)return false;const payload=JSON.parse(raw),ok=acceptCapture(payload);if(ok)localStorage.removeItem(BRIDGE_KEY);return ok}catch(_){return false}}
  function startBridge(){if("BroadcastChannel"in window&&!bridgeChannel){bridgeChannel=new BroadcastChannel(BRIDGE_CHANNEL);bridgeChannel.onmessage=e=>acceptCapture(e.data)}window.addEventListener("message",e=>{if(e.origin===location.origin)acceptCapture(e.data)});window.addEventListener("storage",e=>{if(e.key===BRIDGE_KEY&&e.newValue){try{acceptCapture(JSON.parse(e.newValue))}catch(_){}}});clearInterval(bridgeTimer);bridgeTimer=setInterval(readBridgeStorage,1200);readBridgeStorage()}
  function companionBookmarklet(){const provider=(selected||providers[0]).id,period=$("rosterPeriod").value||new Date().toISOString().slice(0,7),target=location.origin+location.pathname.replace(/[^/]+$/,"")+"companion.html",code=`(()=>{const p={type:"FI_NETLINE_ROSTER",providerId:${JSON.stringify(provider)},period:${JSON.stringify(period)},capturedAt:new Date().toISOString(),source:"NetLine/Crew browser companion",text:document.body.innerText};open(${JSON.stringify(target)}+"#"+encodeURIComponent(JSON.stringify(p)),"_blank")})()`;return"javascript:"+code}
  function installCompanion(){const href=companionBookmarklet();navigator.clipboard?.writeText(href).then(()=>setStatus("Companion copied. Create a browser bookmark named Flight Intelligence Capture Roster, paste the copied code as its address, then run it while the monthly NetLine/Crew roster is open.")).catch(()=>setStatus("Could not copy automatically. Use a browser that allows clipboard access.",true))}
  function handlePaste(){const pasted=$("rosterPaste").value.trim();if(!pasted){preview=[];renderPreview();setStatus("Paste the visible monthly roster text before analysing it.",true);return}analyseText(pasted,"the pasted capture")}
  function open(){selected=null;preview=[];$("rosterFile").value="";$("rosterPaste").value="";$("rosterPeriod").value=new Date().toISOString().slice(0,7);renderProviders();renderConnection();renderPreview();const d=$("rosterDialog");d.showModal?.()||d.setAttribute("open","")}
  function init(){renderProviders();$("rosterPeriod").value=new Date().toISOString().slice(0,7);$("rosterCloseButton").onclick=()=>$("rosterDialog").close?.();$("rosterCancelButton").onclick=()=>$("rosterDialog").close?.();$("rosterFile").onchange=e=>handle(e.target.files[0]);$("rosterParsePasteButton").onclick=handlePaste;$("rosterInstallCompanionButton").onclick=installCompanion;startBridge();$("rosterPortalButton").addEventListener("click",()=>setStatus("FlyBase opened securely in a separate tab. Return here after opening or downloading your roster."));const drop=$("rosterDrop");["dragenter","dragover"].forEach(n=>drop.addEventListener(n,e=>{e.preventDefault();drop.classList.add("dragover")}));["dragleave","drop"].forEach(n=>drop.addEventListener(n,e=>{e.preventDefault();drop.classList.remove("dragover")}));drop.addEventListener("drop",e=>handle(e.dataTransfer.files[0]));$("rosterCommitButton").onclick=()=>{const month=preview[0]?.date?.slice(0,7)||$("rosterPeriod").value,result=window.FI_ROSTER_STORE.importMany(preview);setStatus(`${result.created} roster items imported · ${result.skipped} duplicates skipped.`);preview=[];renderPreview();$("rosterDialog").close?.();window.FI_ROSTER_VIEW?.open(month);window.FI_APP?.toast("Roster imported successfully.")}}
  window.FI_ROSTER={providers,parseText,fileText,detectRosterPeriod,init,open};
})();