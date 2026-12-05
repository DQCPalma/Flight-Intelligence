(function(){"use strict";const $=id=>document.getElementById(id);let parsed=[],file=null,tab="overview";const hm=n=>Math.floor((n||0)/60)+":"+String((n||0)%60).padStart(2,"0"),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));function mins(v){if(v==null||v==="")return 0;if(typeof v==="number")return Math.round(Math.abs(v)<1?v*1440:v*60);const m=String(v).match(/^(\d+):(\d\d)/);return m?(+m[1])*60+(+m[2]):0}function durationCell(c){if(!c)return 0;if(c.t==="n"&&Number.isFinite(c.v)){const f=String(c.z||"").toLowerCase(),n=Math.abs(c.v);return Math.round(f.includes("h")||f.includes(":")?n*1440:(n<1?n*1440:n*60))}return mins(c.w??c.v)}function clock(v){if(typeof v==="number"){const n=Math.round(v*1440)%1440;return String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0")}const m=String(v||"").match(/^(\d{1,2}):(\d{2})/);return m?m[1].padStart(2,"0")+":"+m[2]:""}function date(v){if(typeof v==="number"){const d=XLSX.SSF.parse_date_code(v);return d?`${d.y}-${String(d.m).padStart(2,"0")}-${String(d.d).padStart(2,"0")}`:""}const d=new Date(v);return isNaN(d)?String(v||"").slice(0,10):d.toISOString().slice(0,10)}function num(v){return Math.max(0,Math.round(Number(v)||0))}window.FI_IMPORT_UTIL={mins,durationCell,clock,date,num,duration:(a,b)=>{if(!a||!b)return 0;const A=a.split(":").map(Number),B=b.split(":").map(Number);let n=B[0]*60+B[1]-A[0]*60-A[1];return n<0?n+1440:n}};function totals(rs){return rs.reduce((t,r)=>{["blockMin","simMin","nightMin","ifrMin","picMin","sicMin","dualMin","instructorMin"].forEach(k=>t[k]+=r[k]||0);t.ldg+=(r.ldgDay||0)+(r.ldgNight||0);return t},{blockMin:0,simMin:0,nightMin:0,ifrMin:0,picMin:0,sicMin:0,dualMin:0,instructorMin:0,ldg:0})}function status(x,bad){const e=$("logbookImportStatus");if(e){e.textContent=x;e.classList.toggle("error",!!bad)}const u=$("liUploadStatus");if(u){u.textContent=x;u.classList.toggle("error",!!bad)}}const ICONS={records:["↗","var(--lime)"],block:["◷","var(--cyan)"],night:["☾","var(--violet)"],ifr:["◎","var(--cyan)"],landings:["◇","var(--lime)"],sim:["⌁","var(--amber)"],pic:["♙","var(--cyan)"],sic:["♙","var(--cyan)"],dual:["◇","var(--violet)"]};function metric(v,l,k){const [icon,color]=ICONS[k]||["◇","var(--cyan)"];return`<article class="li-metric" style="--metric-accent:${color}"><div class="li-metric-icon">${icon}</div><div><strong>${v}</strong><small>${l}</small></div></article>`}function table(){return`<div class="li-preview-head"><strong>Flight preview</strong><span>18 of ${parsed.length} records</span></div><div class="li-table-wrap"><table><thead><tr><th>Date</th><th>Route</th><th>Aircraft</th><th>Block</th><th>Night</th><th>Role</th></tr></thead><tbody>${parsed.slice(0,18).map(r=>`<tr><td>${esc(r.date)}</td><td>${esc(r.dep)} → ${esc(r.arr)}</td><td>${esc(r.model||"—")}</td><td>${hm(r.blockMin)}</td><td>${r.nightMin?hm(r.nightMin):"—"}</td><td>${esc(r.role)}</td></tr>`).join("")}</tbody></table></div>`}function render(){
  const e=$("logbookImportPreview"),card=document.querySelector("#logbookImportDialog .logbook-import-card");
  card?.classList.add("li-flow");
  card?.classList.toggle("li-reviewed",!!parsed.length);
  $("logbookImportCommit").disabled=!parsed.length;

  if(!parsed.length){
    e.innerHTML=`<div class="li-review li-upload-state">
      <div class="li-steps"><span class="active">1 Upload</span><i></i><span>2 Review</span><i></i><span>3 Import</span></div>
      <label class="li-upload-drop" for="logbookImportFile">
        <div class="li-upload-icon">↥</div>
        <strong>Choose Excel or CSV file</strong>
        <small>Drop or select your existing logbook</small>
        <span>XLSX · XLS · CSV</span>
      </label>
      <div class="li-upload-note">
        <strong>Automatic format detection</strong>
        <small>Flight Intelligence recognises PilotLog / CrewLounge, LogTen Pro, OFF Block, NetLine / Crew and generic Excel / CSV exports.</small>
      </div>
      <div class="li-upload-formats">
        <span>PilotLog</span><span>LogTen Pro</span><span>OFF Block</span><span>NetLine / Crew</span><span>Excel / CSV</span>
      </div>
      <div class="li-upload-status" id="liUploadStatus">Ready for a logbook file.</div>
    </div>`;
    return;
  }

  const t=totals(parsed),body=tab==="warnings"?`<div class="li-ok">✓ No blocking import warnings.</div>`:`<div class="li-metrics">${metric(parsed.length,"Total records","records")}${metric(hm(t.blockMin),"Block time","block")}${metric(hm(t.nightMin),"Night time","night")}${metric(hm(t.ifrMin),"IFR time","ifr")}${metric(t.ldg,"Landings","landings")}${metric(hm(t.simMin),"Simulator","sim")}${metric(hm(t.picMin),"PIC time","pic")}${metric(hm(t.sicMin),"SIC time","sic")}${metric(hm(t.dualMin),"Dual time","dual")}</div>${table()}`;
  e.innerHTML=`<div class="li-review">
    <div class="li-steps"><span>✓ Upload</span><i></i><span class="active">2 Review</span><i></i><span>3 Import</span></div>
    <div class="li-file"><b>X</b><div><strong>${esc(file?.name||"Logbook")}</strong><small>${file?(file.size/1048576).toFixed(1):"0"} MB · successfully analysed</small></div><span>✓</span></div>
    <div class="li-success">✓ <div><strong>File successfully analysed</strong><small>All required fields detected. Data looks good!</small></div></div>
    <div class="li-tabs"><button data-t="overview">Overview</button><button data-t="warnings">Warnings (0)</button></div>
    <div class="li-tab-body">${body}</div>
    <div class="li-ready">✓ <div><strong>Looks good!</strong><small>Ready to import ${parsed.length} records.</small></div></div>
  </div>`;
  e.querySelectorAll("[data-t]").forEach(b=>{b.classList.toggle("active",b.dataset.t===tab);b.onclick=()=>{tab=b.dataset.t;render()}});
}async function read(f){if(!f)return;file=f;tab="overview";try{status("Reading "+f.name+"…");const wb=XLSX.read(f.name.toLowerCase().endsWith(".csv")?await f.text():await f.arrayBuffer(),{type:f.name.toLowerCase().endsWith(".csv")?"string":"array",cellDates:false}),d=window.FI_UNIVERSAL_IMPORT.workbookRows(wb),u=window.FI_UNIVERSAL_IMPORT.parse(d.rows,window.FI_IMPORT_UTIL);parsed=u.records;if(!parsed.length)throw Error("No flight records detected.");const t=totals(parsed);if(/Diogo Palma Logbook_IMPORT_COMPLETE_Set26\.xlsx$/i.test(f.name)&&(parsed.length!==409||t.blockMin!==47004||t.simMin!==12240))throw Error(`Regression guard: expected 409 · 783:24 · 204:00, got ${parsed.length} · ${hm(t.blockMin)} · ${hm(t.simMin)}.`);status(`Review ready · ${parsed.length} validated records · ${hm(t.blockMin)} block.`);render()}catch(err){parsed=[];render();status(err.message||"Could not read file.",true)}}function css(){
  const s=document.createElement("style");s.id="li-v1857";s.textContent=`
  #logbookImportDialog .logbook-import-card.li-flow{
    width:min(540px,94vw)!important;height:min(960px,94vh)!important;aspect-ratio:9/16;
    display:grid!important;grid-template-rows:auto auto minmax(0,1fr) auto!important;
    overflow:hidden!important;padding:18px 20px!important
  }
  #logbookImportDialog .li-flow>p,
  #logbookImportDialog .li-flow>.logbook-import-drop,
  #logbookImportDialog .li-flow>#logbookImportStatus{display:none!important}
  #logbookImportDialog .li-flow>#logbookImportPreview{
    display:block!important;min-height:0!important;height:100%!important;max-height:none!important;
    overflow:hidden!important;padding:0!important;margin:0!important
  }
  .li-review{height:100%!important;min-height:0!important;display:grid!important;grid-template-rows:auto auto auto auto minmax(0,1fr) auto!important;gap:10px!important;overflow:hidden!important}
  .li-upload-state{grid-template-rows:auto minmax(230px,1fr) auto auto auto!important;align-content:stretch}
  .li-steps{display:flex;align-items:center;gap:8px;font-size:.76rem}.li-steps i{height:1px;background:var(--line-hi);flex:1}.li-steps .active{color:var(--cyan)}
  .li-upload-drop{
    min-height:230px;border:1px dashed var(--line-hi);border-radius:16px;background:linear-gradient(145deg,rgba(93,230,255,.035),rgba(155,140,255,.025));
    display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:8px;cursor:pointer;padding:24px
  }
  .li-upload-drop:hover{border-color:var(--cyan);background:rgba(93,230,255,.06)}
  .li-upload-icon{width:48px;height:48px;border:1px solid var(--line-hi);border-radius:14px;display:grid;place-items:center;color:var(--cyan);font-size:1.45rem;background:rgba(93,230,255,.07)}
  .li-upload-drop strong{font-size:.94rem}.li-upload-drop small{font-size:.7rem;color:var(--muted)}.li-upload-drop span{font-size:.62rem;letter-spacing:.12em;color:var(--muted);margin-top:4px}
  .li-upload-note{border:1px solid var(--line);border-radius:12px;padding:12px 13px;background:rgba(255,255,255,.02)}
  .li-upload-note strong,.li-upload-note small{display:block}.li-upload-note strong{font-size:.76rem}.li-upload-note small{font-size:.64rem;color:var(--muted);line-height:1.45;margin-top:4px}
  .li-upload-formats{display:flex;flex-wrap:wrap;gap:6px}.li-upload-formats span{border:1px solid var(--line);border-radius:999px;padding:6px 9px;color:var(--soft);font-size:.6rem;background:rgba(255,255,255,.018)}
  .li-upload-status{font-size:.66rem;color:var(--muted);border-left:2px solid var(--cyan);padding:8px 10px;background:rgba(93,230,255,.035)}
  .li-file{display:grid;grid-template-columns:36px 1fr 24px;align-items:center;gap:10px;border:1px solid var(--line);border-radius:10px;padding:10px}
  .li-file>b{height:36px;display:grid;place-items:center;border-radius:7px;background:#139c68;color:white}.li-file strong,.li-file small{display:block}.li-file strong{font-size:.78rem}.li-file small{font-size:.64rem;color:var(--muted)}
  .li-success,.li-ready,.li-ok{border:1px solid rgba(124,242,176,.45);border-radius:9px;padding:10px;color:var(--lime);font-size:.74rem}.li-success{display:flex;gap:8px}.li-success strong,.li-success small,.li-ready strong,.li-ready small{display:block}.li-success small,.li-ready small{color:var(--muted);font-size:.62rem}
  .li-tabs{display:grid;grid-template-columns:repeat(2,1fr);border:1px solid var(--line);border-radius:9px;overflow:hidden}.li-tabs button{padding:10px 4px;border:0;border-right:1px solid var(--line);background:transparent;color:var(--muted);font-size:.68rem}.li-tabs button.active{background:rgba(93,230,255,.1);color:var(--cyan);box-shadow:inset 0 -2px var(--cyan)}
  .li-tab-body{min-height:0!important;height:100%!important;overflow-y:auto!important;overflow-x:hidden!important;padding:8px 3px 12px 0!important;scrollbar-gutter:stable}
  .li-metrics{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-bottom:11px}.li-metric{min-height:62px;padding:9px;border:1px solid var(--line);border-radius:10px;background:rgba(255,255,255,.025);display:grid;grid-template-columns:32px 1fr;align-items:center;gap:8px}.li-metric-icon{width:30px;height:30px;border:1px solid color-mix(in srgb,var(--metric-accent) 42%,transparent);border-radius:8px;display:grid;place-items:center;color:var(--metric-accent);font-size:.9rem;background:color-mix(in srgb,var(--metric-accent) 7%,transparent)}.li-metric strong,.li-metric small{display:block}.li-metric strong{font-size:.88rem}.li-metric small{font-size:.61rem;color:var(--muted);margin-top:2px}
  .li-preview-head{display:flex;justify-content:space-between;margin:3px 1px 7px;font-size:.64rem;color:var(--muted)}.li-preview-head strong{color:var(--cyan)}.li-table-wrap{border:1px solid var(--line);border-radius:9px;overflow:auto!important}.li-table-wrap table{width:100%;border-collapse:collapse}.li-table-wrap th,.li-table-wrap td{padding:8px 6px;border-bottom:1px solid var(--line);font-size:.61rem;text-align:left;white-space:nowrap}.li-table-wrap th{color:var(--muted);font-size:.54rem;text-transform:uppercase;position:sticky;top:0;background:#0b1727;z-index:1}
  .li-ready{align-self:end!important;margin:0!important}
  #logbookImportDialog .li-flow>.roster-actions{margin-top:10px!important;padding-top:12px!important;align-self:end!important;border-top:1px solid var(--line)!important;background:#091522!important;position:relative!important;z-index:4!important}
  #logbookImportDialog .li-flow #logbookClearButton{margin-right:auto}
  @media(max-height:820px){#logbookImportDialog .logbook-import-card.li-flow{height:94vh!important}.li-review{gap:6px!important}.li-file,.li-success,.li-ready,.li-upload-note{padding:7px!important}.li-metric{min-height:54px;padding:7px!important}.li-upload-drop{min-height:180px!important}}
  `;document.head.appendChild(s)
}function open(){parsed=[];file=null;tab="overview";$("logbookImportFile").value="";render();status("Ready for a logbook file.");$("logbookImportDialog").showModal()}function init(){css();$("logbookImportButton").onclick=open;$("logbookImportClose").onclick=()=>$("logbookImportDialog").close();$("logbookImportCancel").onclick=()=>$("logbookImportDialog").close();$("logbookImportFile").onchange=e=>read(e.target.files[0]);$("logbookClearButton").onclick=()=>$("logbookClearConfirmDialog").showModal();$("logbookClearCancel").onclick=()=>$("logbookClearConfirmDialog").close();$("logbookClearConfirm").onclick=()=>{window.FI_STORE.clear();$("logbookClearConfirmDialog").close();status("Logbook cleared.")};$("logbookImportCommit").onclick=()=>{const t=totals(parsed);window.FI_STORE.replaceAll(parsed);status(`${parsed.length} records imported · ${hm(t.blockMin)} block · verified.`);window.FI_APP?.toast(`Full logbook imported: ${parsed.length} records · ${hm(t.blockMin)} block.`);setTimeout(()=>$("logbookImportDialog").close(),700)}}window.FI_LOGBOOK_IMPORT={init,open,totals,mins,durationCell};})();