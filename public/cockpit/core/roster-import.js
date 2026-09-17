(function(){
  "use strict";
  const $=id=>document.getElementById(id),esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ROSTER_SCRIPT_URL=document.currentScript?.src||new URL("core/roster-import.js",document.baseURI).href;
  const IATA={PMI:"LEPA",HAJ:"EDDV",FMO:"EDDG",STR:"EDDS",DUS:"EDDL",BER:"EDDB",MUC:"EDDM",NUE:"EDDN",LEJ:"EDDP",ERF:"EDDE",DRS:"EDDC",HAM:"EDDH",CGN:"EDDK",BRE:"EDDW",PAD:"EDLP",DTM:"EDLW",FKB:"EDSB",SCN:"EDDR",LPA:"GCLP",HRG:"HEGN",AGP:"LEMG",BSL:"LFSB",GRZ:"LOWG",SZG:"LOWS",VIE:"LOWW",FAO:"LPFR",ZRH:"LSZH",PRG:"LKPR",BIO:"LEBB",KRK:"EPKK",GOT:"ESGG",LNZ:"LOWL",FMM:"EDJA",BIA:"LFKB"};
  const providers=[{id:"eurowings-europe",name:"Eurowings Europe",airline:"Eurowings Europe",code:"EWE",description:"FlyBase · NetLine/Crew"},{id:"eurowings-germany",name:"Eurowings Germany",airline:"Eurowings GmbH",code:"EWG",description:"FlyBase · NetLine/Crew"}];
  let selected=null,preview=[];
  const BRIDGE_KEY="flight-intelligence.netline.capture.v1",BRIDGE_CHANNEL="flight-intelligence-netline";
  let bridgeChannel=null,bridgeTimer=0;
  const clock=v=>String(v||"").replace(/^([0-2]\d)([0-5]\d)$/,"$1:$2");
  function minutes(a,b){if(!/^\d\d:\d\d$/.test(a)||!/^\d\d:\d\d$/.test(b))return 0;const [ah,am]=a.split(":").map(Number),[bh,bm]=b.split(":").map(Number);let n=bh*60+bm-ah*60-am;if(n<0)n+=1440;return n}
  function iso(day,period){const [year,month]=period.split("-").map(Number);return `${year}-${String(month).padStart(2,"0")}-${String(Number(day)).padStart(2,"0")}`}
  function parseText(text,period,provider=selected||providers[0]){
    const lines=String(text).replace(/\u00a0/g," ").split(/\r?\n/).map(x=>x.replace(/\s+/g," ").trim()).filter(Boolean),records=[];let day="";
    for(const line of lines){
      const explicit=line.match(/\b(\d{1,2})[./-](\d{1,2})[./-](20\d{2})\b/);if(explicit)day=`${explicit[3]}-${explicit[2].padStart(2,"0")}-${explicit[1].padStart(2,"0")}`;
      const named=line.match(/\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s*(\d{1,2})\b/i);if(named)day=iso(named[1],period);
      const flightRe=new RegExp("(?:^|\\s)(?:DH/)?EW\\s*(\\d{3,4})\\s+([A-Z]{3,4})\\s+(\\d{4}|\\d{2}:\\d{2})\\s+(\\d{4}|\\d{2}:\\d{2})\\s+([A-Z]{3,4})(?:\\s+([A-Z]{2}))?","g");const matches=[...line.matchAll(flightRe)];
      for(const m of matches){if(line.includes("DH/EW"))continue;const off=clock(m[3]),on=clock(m[4]),dep=IATA[m[2]]||m[2],arr=IATA[m[5]]||m[5],blockMin=minutes(off,on);records.push({date:day||`${period}-01`,flight:`EW${m[1]}`,dep,arr,off,on,model:"A320",registration:"",captain:"",airline:provider.airline,blockMin,flightMin:0,nightMin:0,ifrMin:blockMin,sicMin:blockMin,role:"PM",toDay:0,toNight:0,ldgDay:0,ldgNight:0,notes:"Imported from Eurowings roster; verify registration, commander and actual operation.",verified:`Roster import · ${provider.name}`})}
      const sim=line.match(/\b(FT\d{2}(?:_[A-Z]{3})?|SIM|FSTD|FFS)\b.*?\b(\d{4}|\d{1,2}:\d{2})\b.*?\b(\d{4}|\d{1,2}:\d{2})\b/i);if(sim&&day){const off=clock(sim[2]),on=clock(sim[3]),duration=minutes(off,on);if(duration)records.push({date:day,flight:sim[1].toUpperCase(),dep:"",arr:"",off,on,model:"A320 FFS",registration:"",captain:"",airline:"Training",blockMin:0,simMin:duration,role:"SIM",notes:"Imported simulator session from Eurowings roster.",verified:`Roster import · ${provider.name}`})}
      if(day&&!matches.length&&!sim){const activity=line.match(/\b(DAY\s*OFF|OFF|REST|RD|FREI|VAC(?:ATION)?|LEAVE|HOL(?:IDAY)?|URLAUB|STBY|SBY|HSB|ASB|RESERVE|TRAINING|TRG|GROUND|COURSE|LPC|OPC)\b/i);if(activity){const code=activity[1].toUpperCase(),type=/OFF|REST|RD|FREI/.test(code)?"rest":/VAC|LEAVE|HOL|URLAUB/.test(code)?"leave":/STBY|SBY|HSB|ASB|RESERVE/.test(code)?"standby":"training",times=[...line.matchAll(/\b(\d{4}|\d{1,2}:\d{2})\b/g)].map(match=>clock(match[1])).filter(value=>/^\d\d:\d\d$/.test(value)),off=times[0]||"",on=times[1]||"",duration=minutes(off,on);records.push({date:day,flight:code,dep:"",arr:"",off,on,model:"",registration:"",captain:"",airline:provider.airline,blockMin:0,simMin:0,durationMin:duration,role:"PM",type,notes:`Imported ${type} from Eurowings roster.`,verified:`Roster import · ${provider.name}`})}}
    }
    const unique=[...new Map(records.map(r=>[[r.date,r.flight,r.dep,r.arr,r.off,r.on,r.role].join("|"),r])).values()];
    const grouped={};unique.filter(r=>r.role!=="SIM"&&(!r.type||r.type==="flight")).forEach(r=>(grouped[r.date]??=[]).push(r));Object.values(grouped).forEach(dayRows=>dayRows.forEach((r,i)=>{const pf=dayRows.length===1||(dayRows.length===2&&i===0)||(dayRows.length>=3&&i<2);r.role=pf?"PF":"PM";r.ldgDay=pf?1:0;r.toDay=pf?1:0}));
    return unique
  }
  async function pdfText(file){const pdfModuleUrl=new URL("../vendor/pdf.min.mjs",ROSTER_SCRIPT_URL).href,workerUrl=new URL("../vendor/pdf.worker.min.mjs",ROSTER_SCRIPT_URL).href,pdfjs=await import(pdfModuleUrl);pdfjs.GlobalWorkerOptions.workerSrc=workerUrl;const pdf=await pdfjs.getDocument({data:await file.arrayBuffer()}).promise,out=[];for(let p=1;p<=pdf.numPages;p++){const page=await pdf.getPage(p),content=await page.getTextContent(),viewport=page.getViewport({scale:1}),matrix=viewport.transform,items=content.items.filter(i=>i.str?.trim()).map(i=>{const x=i.transform[4],y=i.transform[5];return{x:matrix[0]*x+matrix[2]*y+matrix[4],y:matrix[1]*x+matrix[3]*y+matrix[5],s:i.str.trim()}});for(let col=0;col<3;col++){const part=items.filter(i=>i.x>=viewport.width*col/3&&i.x<viewport.width*(col+1)/3).sort((a,b)=>Math.abs(a.y-b.y)>2?a.y-b.y:a.x-b.x);let y=null,line=[];for(const item of part){if(y!==null&&Math.abs(item.y-y)>2){out.push(line.join(" "));line=[]}line.push(item.s);y=item.y}if(line.length)out.push(line.join(" "))}}return out.join("\n")}
  function sheetText(file){return file.arrayBuffer().then(buf=>{const wb=XLSX.read(buf,{type:"array"}),ws=wb.Sheets[wb.SheetNames[0]];return XLSX.utils.sheet_to_csv(ws,{FS:" ",RS:"\n"})})}
  async function fileText(file){const ext=file.name.split(".").pop().toLowerCase();if(ext==="pdf")return pdfText(file);if(["xlsx","xls"].includes(ext))return sheetText(file);return file.text()}
  function setStatus(message,error=false){$("rosterStatus").textContent=message;$("rosterStatus").classList.toggle("error",error)}
  function renderProviders(){$("rosterProviderList").innerHTML=providers.map(p=>`<article data-provider="${p.id}" class="${p.id===selected?.id?"selected":""}" tabindex="0" role="button" aria-pressed="${p.id===selected?.id}"><span class="provider-logo">${p.code}</span><div><strong>${p.name}</strong><small>${p.description}</small></div><i>${p.id===selected?.id?"SELECTED":"CONNECT"}</i></article>`).join("");$("rosterProviderList").querySelectorAll("[data-provider]").forEach(card=>{const pick=()=>{selected=providers.find(p=>p.id===card.dataset.provider);preview=[];renderProviders();renderConnection();renderPreview();setStatus("Open FlyBase, then paste or choose the roster you want to import.")};card.onclick=pick;card.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pick()}}})}
  function renderConnection(){const panel=$("rosterConnectionPanel");panel.hidden=!selected;if(!selected)return;$("rosterConnectionTitle").textContent=`${selected.name} · FlyBase / NetLine Crew`;requestAnimationFrame(()=>$("rosterPortalButton").focus({preventScroll:true}))}
  function renderPreview(){$("rosterPreview").innerHTML=preview.length?`<div class="table-scroll"><table><thead><tr><th>Date</th><th>Flight</th><th>Route</th><th>Off–On</th><th>Block</th><th>Role</th></tr></thead><tbody>${preview.slice(0,80).map(r=>`<tr><td>${esc(r.date.split("-").reverse().join("/"))}</td><td>${esc(r.flight)}</td><td>${esc(r.dep)}–${esc(r.arr)}</td><td>${esc(r.off)}–${esc(r.on)}</td><td>${String(Math.floor((r.blockMin||r.simMin)/60)).padStart(2,"0")}:${String((r.blockMin||r.simMin)%60).padStart(2,"0")}</td><td>${r.role}</td></tr>`).join("")}</tbody></table></div>`:"";$("rosterCommitButton").disabled=!preview.length}
  function analyseText(text,label){const period=$("rosterPeriod").value||new Date().toISOString().slice(0,7);preview=parseText(text,period,selected||providers[0]);renderPreview();setStatus(preview.length?`${preview.length} roster items found in ${label}. Review them before importing.`:`No roster items were recognised in ${label}. Check the selected month or use the original downloaded file.`,!preview.length)}
  async function handle(file){if(!file)return;try{setStatus(`Reading ${file.name}…`);analyseText(await fileText(file),file.name)}catch(e){preview=[];renderPreview();setStatus(`Could not read this roster: ${e.message}`,true)}}
  function capturePayload(raw){
    if(!raw)return null;if(typeof raw==="string")return {text:raw};
    if(raw.type&&raw.type!=="FI_NETLINE_ROSTER"&&raw.type!=="NETLINE_ROSTER")return null;
    return {text:String(raw.text||raw.content||""),period:raw.period||raw.month||"",providerId:raw.providerId||raw.provider||"",capturedAt:raw.capturedAt||new Date().toISOString(),source:raw.source||"NetLine/Crew companion"};
  }
  function acceptCapture(raw){
    const payload=capturePayload(raw);if(!payload||!payload.text.trim())return false;
    if(payload.providerId){const provider=providers.find(p=>p.id===payload.providerId);if(provider){selected=provider;renderProviders();renderConnection()}}
    if(/^\d{4}-\d{2}$/.test(payload.period))$("rosterPeriod").value=payload.period;
    analyseText(payload.text,payload.source||"NetLine/Crew companion");
    setStatus("Roster received from NetLine/Crew · "+preview.length+" items ready for review.");return true;
  }
  function readBridgeStorage(){try{const raw=localStorage.getItem(BRIDGE_KEY);if(!raw)return false;const payload=JSON.parse(raw),ok=acceptCapture(payload);if(ok)localStorage.removeItem(BRIDGE_KEY);return ok}catch(_){return false}}
  function startBridge(){
    if("BroadcastChannel"in window&&!bridgeChannel){bridgeChannel=new BroadcastChannel(BRIDGE_CHANNEL);bridgeChannel.onmessage=e=>acceptCapture(e.data)}
    window.addEventListener("message",e=>{if(e.origin===location.origin)acceptCapture(e.data)});
    window.addEventListener("storage",e=>{if(e.key===BRIDGE_KEY&&e.newValue){try{acceptCapture(JSON.parse(e.newValue))}catch(_){}}});
    clearInterval(bridgeTimer);bridgeTimer=setInterval(readBridgeStorage,1200);readBridgeStorage();
  }
  function companionBookmarklet(){
    const provider=(selected||providers[0]).id,period=$("rosterPeriod").value||new Date().toISOString().slice(0,7);
    const target=location.origin+location.pathname.replace(/[^/]+$/,"")+"companion.html";
    const code=`(()=>{const p={type:"FI_NETLINE_ROSTER",providerId:${JSON.stringify(provider)},period:${JSON.stringify(period)},capturedAt:new Date().toISOString(),source:"NetLine/Crew browser companion",text:document.body.innerText};open(${JSON.stringify(target)}+"#"+encodeURIComponent(JSON.stringify(p)),"_blank")})()`;
    return "javascript:"+code;
  }
  function installCompanion(){
    const href=companionBookmarklet();navigator.clipboard?.writeText(href).then(()=>setStatus("Companion copied. Create a browser bookmark named Flight Intelligence Capture Roster, paste the copied code as its address, then run it while the monthly NetLine/Crew roster is open.")).catch(()=>setStatus("Could not copy automatically. Use a browser that allows clipboard access.",true));
  }
  function handlePaste(){const pasted=$("rosterPaste").value.trim();if(!pasted){preview=[];renderPreview();setStatus("Paste the visible monthly roster text before analysing it.",true);return}analyseText(pasted,"the pasted capture")}
  function open(){selected=null;preview=[];$("rosterFile").value="";$("rosterPaste").value="";$("rosterPeriod").value=new Date().toISOString().slice(0,7);renderProviders();renderConnection();renderPreview();const d=$("rosterDialog");d.showModal?.()||d.setAttribute("open","")}
  function init(){renderProviders();$("rosterPeriod").value=new Date().toISOString().slice(0,7);$("rosterCloseButton").onclick=()=>$("rosterDialog").close?.();$("rosterCancelButton").onclick=()=>$("rosterDialog").close?.();$("rosterFile").onchange=e=>handle(e.target.files[0]);$("rosterParsePasteButton").onclick=handlePaste;$("rosterInstallCompanionButton").onclick=installCompanion;startBridge();$("rosterPortalButton").addEventListener("click",()=>setStatus("FlyBase opened securely in a separate tab. Return here after opening or downloading your roster."));const drop=$("rosterDrop");["dragenter","dragover"].forEach(n=>drop.addEventListener(n,e=>{e.preventDefault();drop.classList.add("dragover")}));["dragleave","drop"].forEach(n=>drop.addEventListener(n,e=>{e.preventDefault();drop.classList.remove("dragover")}));drop.addEventListener("drop",e=>handle(e.dataTransfer.files[0]));$("rosterCommitButton").onclick=()=>{const month=preview[0]?.date?.slice(0,7)||$("rosterPeriod").value;const result=window.FI_ROSTER_STORE.importMany(preview);setStatus(`${result.created} roster items imported · ${result.skipped} duplicates skipped.`);preview=[];renderPreview();$("rosterDialog").close?.();window.FI_ROSTER_VIEW?.open(month);window.FI_APP?.toast("Roster imported successfully.")}}
  window.FI_ROSTER={providers,parseText,fileText,init,open};
})();
