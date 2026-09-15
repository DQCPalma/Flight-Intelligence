(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const hm = value => { const n = Math.max(0, Math.round(Number(value) || 0)); return `${String(Math.floor(n / 60)).padStart(2,"0")}:${String(n % 60).padStart(2,"0")}`; };
  const mins = value => { const match = String(value || "").match(/^(\d{1,3}):([0-5]\d)$/); return match ? Number(match[1]) * 60 + Number(match[2]) : 0; };
  const dmy = iso => iso ? iso.split("-").reverse().join("/") : "—";
  const fields = [
    ["date","Date","date"],["flight","Flight / callsign","text"],["airline","Airline","text"],
    ["dep","Origin (ICAO)","text"],["arr","Destination (ICAO)","text"],["model","Aircraft type","text"],["registration","Registration","text"],
    ["captain","Commander","text"],["role","Role","select"],["off","Off blocks","time"],["takeoff","Takeoff","time"],["landing","Landing","time"],["on","On blocks","time"],
    ["blockMin","Block time","duration"],["flightMin","Flight time","duration"],["nightMin","Night time","duration"],["ifrMin","IFR time","duration"],["sicMin","SIC time","duration"],["simMin","Simulator time","duration"],
    ["toDay","Takeoffs day","number"],["toNight","Takeoffs night","number"],["ldgDay","Landings day","number"],["ldgNight","Landings night","number"],["verified","Source / verification","text"]
  ];
  let activeId = null, editing = false, deleteArmed = false;
  function point(code, left) { return `<g transform="translate(${left ? 52 : 748},105)"><circle r="11"/><text y="38" text-anchor="middle">${esc(code || "—")}</text></g>`; }
  function map(record) {
    return `<svg viewBox="0 0 800 180" role="img" aria-label="Route from ${esc(record.dep)} to ${esc(record.arr)}"><defs><linearGradient id="routeGlow"><stop stop-color="#5de6ff"/><stop offset="1" stop-color="#9b8cff"/></linearGradient></defs><path class="detail-route-line" d="M52 105 Q400 2 748 105"/><path class="detail-route-flight" d="M52 105 Q400 2 748 105"/>${point(record.dep,true)}${point(record.arr,false)}<text class="map-arrow" x="400" y="50" text-anchor="middle">✈</text></svg>`;
  }
  function fallbackPhoto(record) {
    return `<div class="aircraft-fallback"><div class="aircraft-glow"></div><span>✈</span><strong>${esc(record.model || "AIRCRAFT")}</strong><small>${esc(record.registration || record.flight || "REGISTRATION NOT RECORDED")}</small></div>`;
  }
  function renderView(record) {
    const imageUrl = record.registration ? `https://api.planespotters.net/pub/photos/reg/${encodeURIComponent(record.registration)}` : "";
    $("flightDetailBody").innerHTML = `<section class="detail-hero"><div class="detail-photo" id="detailPhoto">${fallbackPhoto(record)}</div><div class="detail-title"><span class="section-kicker">FLIGHT DETAIL</span><h2>${esc(record.dep)} <i>→</i> ${esc(record.arr)}</h2><p>${esc(record.flight || "No callsign")} · ${dmy(record.date)}</p><div class="detail-tags"><span>${esc(record.airline)}</span><span>${esc(record.model)}</span><span>${esc(record.registration || "No registration")}</span><span class="role-badge ${esc(record.role.toLowerCase())}">${esc(record.role)}</span></div></div></section>
      <section class="detail-stat-grid"><article><small>Block time</small><strong>${hm(record.blockMin || record.simMin)}</strong></article><article><small>Flight time</small><strong>${record.flightMin ? hm(record.flightMin) : "Not recorded"}</strong></article><article><small>Night</small><strong>${hm(record.nightMin)}</strong></article><article><small>Commander</small><strong>${esc(record.captain || "Simulator")}</strong></article></section>
      <section class="detail-map">${map(record)}</section>
      <section class="detail-lower"><article class="timeline-card"><div class="detail-section-title"><span>Key times</span><small>UTC</small></div><div class="time-strip">${[["Off blocks",record.off],["Takeoff",record.takeoff],["Landing",record.landing],["On blocks",record.on]].map(([label,value])=>`<div><small>${label}</small><strong>${esc(value || "—")}</strong></div>`).join("")}</div></article><article class="notes-card"><div class="detail-section-title"><span>Pilot notes</span></div><p>${record.notes ? esc(record.notes).replace(/\n/g,"<br>") : "No notes for this record."}</p></article></section>`;
    if (imageUrl) fetch(imageUrl).then(r => r.ok ? r.json() : Promise.reject()).then(data => {
      const item=data?.photos?.[0],photo=item?.thumbnail_large?.src||item?.thumbnail?.src;
      if (photo && activeId === record.id) $("detailPhoto").innerHTML = `<img src="${esc(photo)}" alt="${esc(record.airline)} ${esc(record.model)} ${esc(record.registration)}" loading="lazy"><span class="aircraft-credit">${esc(item?.photographer||"PlaneSpotters.net")} · ${esc(record.registration)}</span>`;
    }).catch(()=>record.registration&&fetch("https://api.planespotters.net/pub/photos/reg/9H-EUC").then(r=>r.json()).then(data=>{const item=data?.photos?.[0],photo=item?.thumbnail_large?.src||item?.thumbnail?.src;if(photo&&activeId===record.id)$("detailPhoto").innerHTML=`<img src="${esc(photo)}" alt="Eurowings Airbus aircraft fallback" loading="lazy"><span class="aircraft-credit">Eurowings fleet fallback · ${esc(item?.photographer||"PlaneSpotters.net")}</span>`}).catch(()=>{}));
    const detailTitle=document.querySelector(".detail-title");if(record.registration&&detailTitle)detailTitle.insertAdjacentHTML("beforeend",`<a class="photo-link" href="https://www.flightradar24.com/data/aircraft/${encodeURIComponent(record.registration.toLowerCase())}" target="_blank" rel="noopener">Aircraft history · ${esc(record.registration)}</a>`);
  }
  function renderEditor(record) {
    $("flightDetailBody").innerHTML = `<form id="flightEditForm" class="flight-edit-form"><div class="editor-head"><div><span class="section-kicker">EDIT RECORD</span><h2>${esc(record.flight || record.route)}</h2></div><p>Every operational field can be corrected. Times are stored in UTC.</p></div><div class="editor-grid">${fields.map(([key,label,type]) => {
      if (type === "select") return `<label><span>${label}</span><select name="${key}"><option ${record.role==="PF"?"selected":""}>PF</option><option ${record.role==="PM"?"selected":""}>PM</option><option ${record.role==="SIM"?"selected":""}>SIM</option></select></label>`;
      const value = type === "duration" ? hm(record[key]) : record[key] ?? "";
      return `<label><span>${label}</span><input name="${key}" type="${type === "duration" ? "text" : type}" value="${esc(value)}" ${type === "duration" ? 'pattern="\\d{1,3}:[0-5]\\d" placeholder="hh:mm"' : ""}></label>`;
    }).join("")}</div><label class="notes-field"><span>Pilot notes</span><textarea name="notes" rows="5" maxlength="4000">${esc(record.notes)}</textarea></label><div class="editor-actions"><button type="button" class="button danger" id="deleteFlightButton">Delete flight</button><span class="editor-spacer"></span><button type="button" class="button" id="cancelEditButton">Cancel</button><button type="submit" class="button primary">Save changes</button></div></form>`;
    $("cancelEditButton").onclick = () => { editing = false; render(); };
    $("deleteFlightButton").onclick = event => {
      if (!deleteArmed) { deleteArmed = true; event.currentTarget.textContent = "Click again to confirm"; event.currentTarget.classList.add("armed"); return; }
      window.FI_STORE.remove(activeId); close(); window.FI_APP?.toast("Flight deleted.");
    };
    $("flightEditForm").onsubmit = event => {
      event.preventDefault(); const data = Object.fromEntries(new FormData(event.currentTarget));
      fields.filter(x=>x[2]==="duration").forEach(([key])=>data[key]=mins(data[key]));
      fields.filter(x=>x[2]==="number").forEach(([key])=>data[key]=Number(data[key])||0);
      window.FI_STORE.update(activeId, data); editing = false; render(); window.FI_APP?.toast("Flight saved.");
    };
  }
  function render() {
    const record = window.FI_STORE.get(activeId); if (!record) return close();
    deleteArmed = false; $("detailEditButton").hidden = editing; $("detailDuplicateButton").hidden = editing;
    editing ? renderEditor(record) : renderView(record);
  }
  function open(id) { activeId = id; editing = false; render(); const d=$("flightDetailDialog"); typeof d.showModal === "function" ? d.showModal() : d.setAttribute("open",""); }
  function close() { const d=$("flightDetailDialog"); d.close?.(); d.removeAttribute("open"); activeId=null; editing=false; }
  function init() {
    $("detailCloseButton").onclick=close; $("detailEditButton").onclick=()=>{editing=true;render();};
    $("detailDuplicateButton").onclick=()=>{const copy=window.FI_STORE.duplicate(activeId);activeId=copy.id;render();window.FI_APP?.toast("Flight duplicated.");};
    $("flightDetailDialog").addEventListener("click",e=>{if(e.target===$("flightDetailDialog")) close();});
  }
  window.FI_DETAIL={init,open,close};
})();
